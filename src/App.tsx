import React from 'react';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { FloatingWhatsAppButton } from './components/FloatingWhatsAppButton';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { SearchOverlay } from './components/SearchOverlay';
import { ToastStack } from './components/ToastStack';
import { StoreProvider, useStore } from './context/StoreContext';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AboutPage, CareGuidePage, InfoPolicyPage } from './pages/CareAndAboutPages';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';
import { WishlistPage } from './pages/WishlistPage';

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
        return <AdminDashboardPage />;
      case 'info':
        return <InfoPolicyPage topic={route.topic} />;
    }
  };

  if (route.page === 'admin') {
    return (
      <div className="min-h-screen bg-[#FAF8F4] text-[#232723]">
        <AdminDashboardPage />
        <AuthModal />
        <ToastStack />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#232723]">
      <Header />
      <div className="flex-1">{renderPage()}</div>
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
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
