import React, { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, Menu, Settings, LogOut, RefreshCw, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppView } from '../types';
import { Avatar, BrandLogo } from './Brand';

interface NavItem {
  label: string;
  view: AppView;
}

export const Header: React.FC = () => {
  const {
    view,
    setView,
    activePublicSection,
    scrollToPublicSection,
    activeRole,
    openAuth,
    logout,
    donorProfile,
    volunteerProfile,
    needHelpProfile,
    notifications,
    markAllNotificationsRead,
    refreshLiveData,
    isRefreshingLiveData,
  } = useApp();

  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  if (view === 'auth') return null;

  const publicNav: NavItem[] = [
    { label: 'Home', view: 'home' },
    { label: 'Collection Points', view: 'collection-points' },
    { label: 'Shelter Needs', view: 'shelter-needs' },
    { label: 'Active Routes', view: 'active-routes' },
    { label: 'About', view: 'about' },
  ];

  const donorNav: NavItem[] = [
    { label: 'Dashboard', view: 'donor-dashboard' },
    { label: 'Collection Points', view: 'donor-collection-points' },
    { label: 'My Donations', view: 'donor-my-donations' },
  ];

  const volunteerNav: NavItem[] = [
    { label: 'Dashboard', view: 'volunteer-dashboard' },
    { label: 'Available Pickups', view: 'volunteer-available-pickups' },
    { label: 'My Routes', view: 'volunteer-my-routes' },
    { label: 'Shelter Needs', view: 'volunteer-shelter-needs' },
  ];

  const needHelpNav: NavItem[] = [
    { label: 'Dashboard', view: 'needhelp-dashboard' },
    { label: 'Request Items', view: 'needhelp-request-items' },
    { label: 'My Requests', view: 'needhelp-my-requests' },
  ];

  const navItems = !activeRole
    ? publicNav
    : activeRole === 'donor'
    ? donorNav
    : activeRole === 'volunteer'
    ? volunteerNav
    : needHelpNav;

  const homeTarget: AppView = !activeRole
    ? 'home'
    : activeRole === 'donor'
    ? 'donor-dashboard'
    : activeRole === 'volunteer'
    ? 'volunteer-dashboard'
    : 'needhelp-dashboard';

  const roleAccountLabel =
    activeRole === 'donor'
      ? 'Donor Account'
      : activeRole === 'volunteer'
      ? 'Volunteer Account'
      : 'Need Help Account';

  const currentUser =
    activeRole === 'donor'
      ? { name: donorProfile.fullName, avatar: donorProfile.avatarUrl, initials: 'DC' }
      : activeRole === 'volunteer'
      ? { name: volunteerProfile.fullName, avatar: volunteerProfile.avatarUrl, initials: 'AC' }
      : { name: needHelpProfile.fullName, avatar: needHelpProfile.avatarUrl, initials: 'SJ' };

  const roleNotifications = notifications.filter((n) => n.role === activeRole);
  const unreadCount = roleNotifications.filter((n) => !n.read).length;

  return (
    <header className="sticky top-0 z-40 w-full bg-[#FFFBF7]/95 backdrop-blur border-b border-[#F0E4D8]">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 h-[68px] flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => {
            if (!activeRole) {
              scrollToPublicSection('home');
            } else {
              setView(homeTarget);
            }
            setMobileOpen(false);
          }}
          className="cursor-pointer focus-visible:rounded-md"
          aria-label="Blanket Run Home"
        >
          <BrandLogo variant="outline" />
        </button>

        {/* Zone 2: Primary Navigation */}
        <nav className="hidden md:flex items-center gap-7 h-full">
          {navItems.map((item) => {
            const isActive = !activeRole
              ? view === 'home' && activePublicSection === item.view
              : view === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => {
                  if (!activeRole && item.view === 'home') {
                    scrollToPublicSection('home');
                  } else if (!activeRole && (item.view === 'collection-points' || item.view === 'shelter-needs' || item.view === 'active-routes' || item.view === 'about')) {
                    scrollToPublicSection(item.view);
                  } else {
                    setView(item.view);
                  }
                }}
                className={`relative h-full inline-flex items-center text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive ? 'text-[#E85D2A] font-semibold' : 'text-[#2D3748] hover:text-[#E85D2A]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#E85D2A] rounded-t-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Right action / account */}
        <div className="flex items-center gap-3 shrink-0">
          {!activeRole ? (
            <button
              type="button"
              onClick={() => openAuth('signup', 'donor')}
              className="hidden sm:inline-flex items-center px-5 py-2.5 rounded-lg border border-[#F0BFA0] bg-[#FFEFE2] hover:bg-[#FFE3CC] text-[#152033] text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Sign In / Sign Up
            </button>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Notifications */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    setMenuOpen(false);
                  }}
                  aria-label="Open notifications"
                  className="relative w-9 h-9 rounded-full flex items-center justify-center text-[#152033] hover:bg-[#FFF0E8] transition-colors cursor-pointer"
                >
                  <Bell className="w-[18px] h-[18px]" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 min-w-4 h-4 rounded-full bg-[#E85D2A] px-1 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-[#EDE1D6] shadow-xl overflow-hidden z-50">
                    <div className="px-4 py-3 border-b border-[#F2E9E1] flex items-center justify-between">
                      <span className="text-sm font-bold text-[#152033]">Notifications</span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          disabled={isRefreshingLiveData}
                          onClick={() => void refreshLiveData()}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A5568] hover:text-[#E85D2A] disabled:opacity-50 cursor-pointer"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshingLiveData ? 'animate-spin' : ''}`} />
                          Refresh
                        </button>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={markAllNotificationsRead}
                            className="text-xs font-semibold text-[#E85D2A] hover:underline cursor-pointer"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="max-h-72 overflow-y-auto warm-scroll divide-y divide-[#F6EEE7]">
                      {roleNotifications.length === 0 ? (
                        <p className="p-4 text-xs text-[#6B7280] text-center">No notifications yet.</p>
                      ) : (
                        roleNotifications.map((n) => (
                          <div key={n.id} className={`px-4 py-3 text-xs ${n.read ? 'bg-white' : 'bg-[#FFF7F0]'}`}>
                            <p className="text-[#152033] font-medium leading-snug">{n.title}</p>
                            <p className="text-[#6B7280] mt-1">{n.time}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User account dropdown */}
              <div className="relative" ref={accountRef}>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen((o) => !o);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-2.5 pl-1 pr-2.5 py-1 rounded-full hover:bg-[#FFF0E8] transition-colors cursor-pointer"
                >
                  <Avatar src={currentUser.avatar} alt={currentUser.name} initials={currentUser.initials} size="sm" />
                  <span className="hidden sm:flex flex-col items-start text-left leading-tight">
                    <span className="text-[12px] font-bold text-[#152033] whitespace-nowrap">{roleAccountLabel}</span>
                    <span className="text-[11px] text-[#6B7280] whitespace-nowrap">{currentUser.name}</span>
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#6B7280] hidden sm:block" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl border border-[#EDE1D6] shadow-xl py-1.5 z-50">
                    <button
                      type="button"
                      onClick={() => {
                        setView('profile-settings');
                        setMenuOpen(false);
                      }}
                      className={`w-full px-3.5 py-2 text-left text-[13px] font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                        view === 'profile-settings'
                          ? 'bg-[#E85D2A] text-white'
                          : 'text-[#152033] hover:bg-[#FFF0E8]'
                      }`}
                    >
                      <Settings className="w-4 h-4" />
                      Profile Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        logout();
                      }}
                      className="w-full px-3.5 py-2 text-left text-[13px] font-medium text-[#152033] hover:bg-[#FFF0E8] flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="md:hidden w-9 h-9 rounded-lg border border-[#EDE1D6] bg-white flex items-center justify-center text-[#152033] cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#FFFBF7] border-t border-[#F0E4D8] px-5 py-4 space-y-2">
          {navItems.map((item) => {
            const isActive = !activeRole
              ? view === 'home' && activePublicSection === item.view
              : view === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => {
                  if (!activeRole && item.view === 'home') {
                    scrollToPublicSection('home');
                  } else if (!activeRole && (item.view === 'collection-points' || item.view === 'shelter-needs' || item.view === 'active-routes' || item.view === 'about')) {
                    scrollToPublicSection(item.view);
                  } else {
                    setView(item.view);
                  }
                  setMobileOpen(false);
                }}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive ? 'bg-[#FFF0E8] text-[#E85D2A] font-semibold' : 'text-[#152033] hover:bg-[#FFF0E8]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          {!activeRole && (
            <button
              type="button"
              onClick={() => {
                openAuth('signup', 'donor');
                setMobileOpen(false);
              }}
              className="w-full mt-2 px-4 py-2.5 rounded-lg bg-[#E85D2A] text-white text-sm font-semibold"
            >
              Sign In / Sign Up
            </button>
          )}
        </div>
      )}
    </header>
  );
};
