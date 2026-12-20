/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { ToastStack } from './components/Modal';
import { PublicLandingScrollPage } from './pages/public/PublicPages';
import { AuthPage } from './pages/auth/AuthPage';
import { DonorDashboard } from './pages/donor/DonorDashboard';
import { DonorCollectionPoints } from './pages/donor/DonorCollectionPoints';
import { DonorMyDonations } from './pages/donor/DonorMyDonations';
import { VolunteerDashboard } from './pages/volunteer/VolunteerDashboard';
import { VolunteerAvailablePickups } from './pages/volunteer/VolunteerAvailablePickups';
import { VolunteerShelterNeeds } from './pages/volunteer/VolunteerShelterNeeds';
import { VolunteerMyRoutes } from './pages/volunteer/VolunteerMyRoutes';
import { NeedHelpDashboard } from './pages/needhelp/NeedHelpDashboard';
import { NeedHelpRequestItems } from './pages/needhelp/NeedHelpRequestItems';
import { NeedHelpMyRequests } from './pages/needhelp/NeedHelpMyRequests';
import { ProfileSettings } from './pages/shared/ProfileSettings';

const AppContent: React.FC = () => {
  const { view, isAuthenticated, activeRole, isLoadingLiveData, isRefreshingLiveData } = useApp();

  const isPublicView =
    view === 'home' ||
    view === 'collection-points' ||
    view === 'shelter-needs' ||
    view === 'active-routes' ||
    view === 'about';

  if (!isAuthenticated && !isPublicView) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FFF7F0] text-[#152033]">
        <main className="flex-1">
          <AuthPage />
        </main>
        <ToastStack />
      </div>
    );
  }

  const renderView = () => {
    switch (view) {
      case 'home':
      case 'collection-points':
      case 'shelter-needs':
      case 'active-routes':
      case 'about':
        return <PublicLandingScrollPage />;
      case 'auth':
        return activeRole === 'donor'
          ? <DonorDashboard />
          : activeRole === 'volunteer'
            ? <VolunteerDashboard />
            : <NeedHelpDashboard />;
      case 'donor-dashboard':
        return <DonorDashboard />;
      case 'donor-collection-points':
        return <DonorCollectionPoints />;
      case 'donor-my-donations':
        return <DonorMyDonations />;
      case 'volunteer-dashboard':
        return <VolunteerDashboard />;
      case 'volunteer-available-pickups':
        return <VolunteerAvailablePickups />;
      case 'volunteer-shelter-needs':
        return <VolunteerShelterNeeds />;
      case 'volunteer-my-routes':
        return <VolunteerMyRoutes />;
      case 'needhelp-dashboard':
        return <NeedHelpDashboard />;
      case 'needhelp-request-items':
        return <NeedHelpRequestItems />;
      case 'needhelp-my-requests':
        return <NeedHelpMyRequests />;
      case 'profile-settings':
        return <ProfileSettings />;
      default:
        return <PublicLandingScrollPage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF7F0] text-[#152033]">
      <Header />
      {(isLoadingLiveData || isRefreshingLiveData) && (
        <div role="status" className="flex items-center justify-center gap-2 border-b border-[#F0E4D8] bg-white/80 px-4 py-2 text-xs font-medium text-[#4A5568]">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#E85D2A] border-r-transparent" />
          {isLoadingLiveData ? 'Loading live updates…' : 'Refreshing live updates…'}
        </div>
      )}
      <main className="flex-1">{renderView()}</main>
      <ToastStack />
    </div>
  );
};

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends React.Component<React.PropsWithChildren, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Blanket Run encountered a rendering error.', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FFF7F0] px-5 text-center text-[#152033]">
          <div className="max-w-md rounded-2xl border border-[#EDE1D6] bg-white p-8 shadow-lg">
            <h1 className="text-xl font-bold">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#6B7280]">
              Blanket Run could not display this page. Reload to try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-[#E85D2A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#D14D1E]"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ErrorBoundary>
  );
}
