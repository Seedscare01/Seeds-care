import React, { useState } from 'react';
import { Heart, Menu, Search, ShoppingBag, User as UserIcon, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const Header: React.FC = () => {
  const {
    route,
    navigate,
    cartCount,
    wishlistIds,
    user,
    siteContent,
    setIsCartOpen,
    setIsAuthModalOpen,
    setIsSearchOpen,
  } = useStore();

  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const showAnnouncement =
    siteContent.announcement.enabled &&
    Boolean(siteContent.announcement.text.trim()) &&
    !announcementDismissed;

  const navItems: { label: string; isActive: boolean; action: () => void }[] = [
    {
      label: 'Shop All',
      isActive: route.page === 'shop' && !route.category,
      action: () => navigate({ page: 'shop' }),
    },
    {
      label: 'Indoor',
      isActive: route.page === 'shop' && route.category === 'Indoor Plants',
      action: () => navigate({ page: 'shop', category: 'Indoor Plants' }),
    },
    {
      label: 'Outdoor',
      isActive: route.page === 'shop' && route.category === 'Outdoor Plants',
      action: () => navigate({ page: 'shop', category: 'Outdoor Plants' }),
    },
    {
      label: 'Planters',
      isActive: route.page === 'shop' && route.category === 'Ceramic Pots',
      action: () => navigate({ page: 'shop', category: 'Ceramic Pots' }),
    },
    {
      label: 'Care & Gifts',
      isActive: route.page === 'care' || (route.page === 'shop' && route.category === 'Gift Sets'),
      action: () => navigate({ page: 'care' }),
    },
  ];

  return (
    <div className="sticky top-0 z-40">
      {showAnnouncement && (
        <div className="bg-[#1E3F2E] text-[#FAF8F4] h-8 px-4 flex items-center justify-center relative text-xs tracking-wide">
          <p className="truncate pr-6">{siteContent.announcement.text}</p>
          <button
            type="button"
            onClick={() => setAnnouncementDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#FAF8F4]/80 hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="bg-[#FAF8F4]/95 backdrop-blur-md border-b border-[#232723]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className="font-display text-2xl font-semibold tracking-tight text-[#1E3F2E] whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3F2E] rounded"
          >
            {siteContent.brand.name}
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#282C28]/80"
            aria-label="Main navigation"
          >
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors focus:outline-none focus-visible:text-[#244B37] ${
                  item.isActive
                    ? 'border-[#244B37] text-[#244B37]'
                    : 'border-transparent hover:text-[#244B37] hover:border-[#244B37]/40'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Primary action & utility icons */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search plants and pots"
              className="w-10 h-10 rounded-lg flex items-center justify-center text-[#282C28] hover:bg-[#EFECE4] transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => navigate({ page: 'wishlist' })}
              aria-label="Wishlist"
              className="hidden sm:flex relative w-10 h-10 rounded-lg items-center justify-center text-[#282C28] hover:bg-[#EFECE4] transition-colors"
            >
              <Heart className="w-4 h-4" />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1.5 right-1.5 text-[10px] font-semibold text-[#244B37] tabular-nums">
                  {wishlistIds.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => (user ? navigate({ page: 'account' }) : setIsAuthModalOpen(true))}
              aria-label={user ? 'My account' : 'Sign in'}
              className="hidden sm:flex w-10 h-10 rounded-lg items-center justify-center text-[#282C28] hover:bg-[#EFECE4] transition-colors"
            >
              <UserIcon className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#244B37] text-[#F7F5EF] text-xs font-medium hover:bg-[#1B3A2A] transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Bag</span>
              <span className="tabular-nums">({cartCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle menu"
              className="lg:hidden w-10 h-10 rounded-lg flex items-center justify-center text-[#282C28] hover:bg-[#EFECE4]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#FAF8F4] border-t border-[#282C28]/10 px-4 py-4 space-y-1">
            {[
              { label: 'Home', action: () => navigate({ page: 'home' }) },
              { label: 'Shop All', action: () => navigate({ page: 'shop' }) },
              { label: 'Indoor Plants', action: () => navigate({ page: 'shop', category: 'Indoor Plants' }) },
              { label: 'Outdoor Plants', action: () => navigate({ page: 'shop', category: 'Outdoor Plants' }) },
              { label: 'Pots & Planters', action: () => navigate({ page: 'shop', category: 'Ceramic Pots' }) },
              { label: 'Gift Sets', action: () => navigate({ page: 'shop', category: 'Gift Sets' }) },
              { label: 'Plant Care Guide', action: () => navigate({ page: 'care' }) },
              { label: 'About Us', action: () => navigate({ page: 'about' }) },
              { label: `Wishlist (${wishlistIds.length})`, action: () => navigate({ page: 'wishlist' }) },
              {
                label: user ? 'My Account' : 'Sign In / Register',
                action: () => (user ? navigate({ page: 'account' }) : setIsAuthModalOpen(true)),
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  item.action();
                  setMobileMenuOpen(false);
                }}
                className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#282C28] hover:bg-[#EFECE4]"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>
    </div>
  );
};
