import React, { Suspense, lazy } from 'react';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingWhatsAppButton } from './components/FloatingWhatsAppButton';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { SearchOverlay } from './components/SearchOverlay';
import { ToastStack } from './components/ToastStack';
import { StoreProvider, useStore } from './context/StoreContext';
import { AccountPage } from './pages/AccountPage';
import { AboutPage, CareGuidePage, InfoPolicyPage } from './pages/CareAndAboutPages';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';
import { WishlistPage } from './pages/WishlistPage';

const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);

const AdminLoadingSkeleton: React.FC = () => (
  <div className="min-h-screen bg-[#FAF8F4] p-6 sm:p-10 space-y-6 animate-pulse">
    <div className="h-12 w-64 rounded-xl bg-[#EFECE4]" />
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-2 h-80 rounded-2xl bg-[#EFECE4]" />
      <div className="lg:col-span-10 h-96 rounded-2xl bg-white border border-[#232723]/8" />
    </div>
  </div>
);

const AppShell: React.FC = () => {
  const { route } = useStore();

  const renderPage = () => {
    switch (route.page) {
      case 'home':
        return <HomePage />;
      case 'shop':
        return <ShopPage initialCategory={route.category} initialQuery={route.query} />;
      case 'product':
        return <ProductDetailPage slug={route.slug} />;
      case 'checkout':
        return <CheckoutPage />;
      case 'wishlist':
        return <WishlistPage />;
      case 'account':
        return <AccountPage />;
      case 'care':
        return <CareGuidePage />;
      case 'about':
        return <AboutPage />;
      case 'admin':
        return null;
      case 'info':
        return <InfoPolicyPage topic={route.topic} />;
    }
  };

  if (route.page === 'admin') {
    return (
      <div className="min-h-screen bg-[#FAF8F4] text-[#232723]">
        <Suspense fallback={<AdminLoadingSkeleton />}>
          <AdminDashboardPage />
        </Suspense>
        <AuthModal />
        <ToastStack />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#232723]">
      <Header />
      <div key={`${route.page}-${route.page === 'product' ? route.slug : route.page === 'shop' ? route.category || '' : route.page === 'info' ? route.topic : ''}`} className="flex-1 animate-page-enter">
        {renderPage()}
      </div>
      <Footer />
      <FloatingWhatsAppButton />
      <CartDrawer />
      <AuthModal />
      <SearchOverlay />
      <ToastStack />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
