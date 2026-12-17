import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BhoomiAIGuru } from './components/BhoomiAIGuru';
import { Header, type AppRoute } from './components/Header';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AddListingPage } from './pages/AddListingPage';
import { AdminPage } from './pages/AdminPage';
import { AgreementsPage } from './pages/AgreementsPage';
import { AuthPage } from './pages/AuthPage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { LandDetailsPage } from './pages/LandDetailsPage';
import { MyListingsPage } from './pages/MyListingsPage';
import { ProfilePage } from './pages/ProfilePage';
import { RentRequestsPage } from './pages/RentRequestsPage';
import { SeekerPage, type SeekerFilterState } from './pages/SeekerPage';

function AppShell() {
  const { t } = useTranslation();
  const { isPasswordRecovery, authUrlError, authCallbackStatus } = useAuth();
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' && window.location.pathname === '/auth/callback'
      ? '/auth/callback'
      : '/'
  );
  const [seekerFilters, setSeekerFilters] = useState<Partial<SeekerFilterState> | undefined>(
    undefined
  );
  const [reopenConvId, setReopenConvId] = useState<string | null>(null);
  const [aiOpenSignal, setAiOpenSignal] = useState(0);

  useEffect(() => {
    if (isPasswordRecovery || authUrlError || authCallbackStatus !== 'idle') {
      setRoute('/auth');
    }
  }, [isPasswordRecovery, authUrlError, authCallbackStatus]);

  const navigate = (next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderPage = () => {
    if (route === '/') {
      return (
        <HomePage
          onSearchNavigate={(filters) => {
            setSeekerFilters(filters);
            navigate('/search');
          }}
          onViewLand={(id) => navigate(`/land/${id}`)}
          onNavigateAddListing={() => navigate('/add-listing')}
          onNavigateRentRequests={() => navigate('/rent-requests')}
          onNavigateAgreements={() => navigate('/agreements')}
          onOpenAI={() => setAiOpenSignal((s) => s + 1)}
        />
      );
    }

    if (route === '/search') {
      return (
        <SeekerPage
          initialFilters={seekerFilters}
          onViewLand={(id) => navigate(`/land/${id}`)}
        />
      );
    }

    if (route === '/add-listing') {
      return (
        <AddListingPage
          onRequireAuth={() => navigate('/auth')}
          onSaved={() => navigate('/my-listings')}
          onCancel={() => navigate('/my-listings')}
        />
      );
    }

    if (route.startsWith('/add-listing/')) {
      const id = route.slice('/add-listing/'.length);
      return (
        <AddListingPage
          listingId={id}
          onRequireAuth={() => navigate('/auth')}
          onSaved={() => navigate('/my-listings')}
          onCancel={() => navigate('/my-listings')}
        />
      );
    }

    if (route === '/my-listings') {
      return (
        <MyListingsPage
          onRequireAuth={() => navigate('/auth')}
          onAddListing={() => navigate('/add-listing')}
          onEditListing={(id) => navigate(`/add-listing/${id}`)}
          onViewLand={(id) => navigate(`/land/${id}`)}
        />
      );
    }

    if (route === '/rent-requests') {
      return (
        <RentRequestsPage
          onRequireAuth={() => navigate('/auth')}
          onViewLand={(id) => navigate(`/land/${id}`)}
          onCreateAgreement={() => navigate('/agreements')}
        />
      );
    }

    if (route.startsWith('/land/')) {
      const id = route.slice('/land/'.length);
      return (
        <LandDetailsPage
          listingId={id}
          onBack={() => navigate('/search')}
          onRequireAuth={() => navigate('/auth')}
        />
      );
    }

    if (route === '/agreements') {
      return <AgreementsPage onRequireAuth={() => navigate('/auth')} />;
    }

    if (route === '/history') {
      return (
        <HistoryPage
          onRequireAuth={() => navigate('/auth')}
          onReopenAIConversation={(convId) => setReopenConvId(convId)}
          onViewLand={(id) => navigate(`/land/${id}`)}
          onReopenSearch={(filters) => {
            setSeekerFilters(filters);
            navigate('/search');
          }}
        />
      );
    }

    if (route === '/profile') {
      return (
        <ProfilePage
          onNavigateAuth={() => navigate('/auth')}
          onNavigateAdmin={() => navigate('/admin')}
        />
      );
    }

    if (route === '/auth' || route === '/auth/callback') {
      return <AuthPage onSuccess={() => navigate('/')} />;
    }

    if (route === '/admin') {
      return (
        <AdminPage
          onRequireAuth={() => navigate('/auth')}
          onLoggedOut={() => navigate('/')}
        />
      );
    }

    return null;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#111827]">
      <Header currentRoute={route} onNavigate={navigate} />

      <main className="flex-1">{renderPage()}</main>

      <footer className="bg-white border-t border-gray-200 py-6 px-4 sm:px-6 text-sm text-[#6B7280]">
        <div className="max-w-[1280px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <p className="font-bold text-[#111827]">
            <span className="text-[#F59E0B]">{t('brand.name')}</span> – {t('brand.tagline')}
          </p>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <button
              type="button"
              onClick={() => navigate('/search')}
              className="hover:text-[#16A34A] cursor-pointer"
            >
              {t('nav.search')}
            </button>
            <button
              type="button"
              onClick={() => navigate('/add-listing')}
              className="hover:text-[#16A34A] cursor-pointer"
            >
              {t('nav.addLandListing')}
            </button>
            <button
              type="button"
              onClick={() => navigate('/agreements')}
              className="hover:text-[#16A34A] cursor-pointer"
            >
              {t('nav.agreements')}
            </button>
            <span>© {new Date().getFullYear()} Bhoomi – Land Rental Application</span>
          </div>
        </div>
      </footer>

      <BhoomiAIGuru
        externalConversationId={reopenConvId}
        onExternalConversationHandled={() => setReopenConvId(null)}
        externalOpenSignal={aiOpenSignal}
        onViewLand={(id) => navigate(`/land/${id}`)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
