import React, { useState } from 'react';
import { ChevronDown, Heart, Menu, Search, ShoppingBag, User as UserIcon, X } from 'lucide-react';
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
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [expandedMobileId, setExpandedMobileId] = useState<string | null>(null);

  const showAnnouncement =
    siteContent.announcement.enabled &&
    Boolean(siteContent.announcement.text.trim()) &&
    !announcementDismissed;

  const navItems = (siteContent.headerNav || []).map((item) => {
    const targetCategory = (item.category || '').trim();
    const subItems = (item.subItems || []).filter((s) => s.label.trim());
    const activeSubItem =
      route.page === 'shop'
        ? subItems.find((s) => (s.category || '').trim() === route.category)
        : undefined;
    return {
      id: item.id,
      label: item.label,
      displayLabel: activeSubItem ? activeSubItem.label : item.label,
      category: targetCategory,
      subItems,
      isActive:
        route.page === 'shop' &&
        ((targetCategory ? route.category === targetCategory : !route.category) || Boolean(activeSubItem)),
      action: () =>
        targetCategory
          ? navigate({ page: 'shop', category: targetCategory })
          : navigate({ page: 'shop' }),
    };
  });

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

          {/* Zone 2: Concise single-line nav links with smooth hover & dropdown animations */}
          <nav
            className="hidden lg:flex items-center gap-3 text-sm font-medium text-[#282C28]/85"
            aria-label="Main navigation"
          >
            {navItems.map((item) => {
              const hasDropdown = item.subItems.length > 0;
              const isOpen = openDropdownId === item.id;
              return (
                <div
                  key={item.id}
                  className="relative py-2 group"
                  onMouseEnter={() => hasDropdown && setOpenDropdownId(item.id)}
                  onMouseLeave={() => hasDropdown && setOpenDropdownId(null)}
                >
                  <button
                    type="button"
                    aria-haspopup={hasDropdown ? 'menu' : undefined}
                    aria-expanded={hasDropdown ? isOpen : undefined}
                    onClick={() => {
                      item.action();
                      setOpenDropdownId(null);
                    }}
                    className={`relative inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 px-3.5 py-2 rounded-lg transition-all duration-200 ease-out hover:-translate-y-0.5 hover:bg-[#EFECE4]/80 hover:text-[#1E3F2E] active:scale-95 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3F2E]/30 ${
                      item.isActive ? 'text-[#1E3F2E] bg-[#EFECE4]/55' : ''
                    }`}
                  >
                    <span>{item.displayLabel}</span>
                    {hasDropdown && (
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ease-out ${
                          isOpen
                            ? 'rotate-180 text-[#1E3F2E]'
                            : 'text-[#5C645C] group-hover:translate-y-0.5 group-hover:text-[#1E3F2E]'
                        }`}
                      />
                    )}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute left-3.5 right-3.5 bottom-1 h-[1.5px] rounded-full bg-[#1E3F2E] transition-transform duration-250 ease-out origin-center ${
                        item.isActive || isOpen
                          ? 'scale-x-100'
                          : 'scale-x-0 group-hover:scale-x-100'
                      }`}
                    />
                  </button>

                  {hasDropdown && isOpen && (
                    <div
                      role="menu"
                      className="absolute left-0 top-full pt-1.5 z-50 min-w-[224px]"
                    >
                      <div className="animate-nav-dropdown bg-white rounded-xl border border-[#232723]/12 shadow-[0_18px_44px_rgba(30,63,46,0.14)] p-1.5 overflow-hidden">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            item.action();
                            setOpenDropdownId(null);
                          }}
                          className="group/item w-full flex items-center justify-between text-left px-3.5 py-2.5 rounded-lg text-xs font-semibold text-[#1E3F2E] hover:bg-[#EFECE4]/80 active:scale-[0.98] transition-all duration-150 border-b border-[#232723]/6 mb-1"
                        >
                          <span className="transition-transform duration-150 group-hover/item:translate-x-1">
                            All {item.label}
                          </span>
                          <span className="text-[11px] opacity-0 -translate-x-1 transition-all duration-150 group-hover/item:opacity-100 group-hover/item:translate-x-0">
                            →
                          </span>
                        </button>
                        {item.subItems.map((sub, sIdx) => {
                          const subCat = (sub.category || '').trim();
                          const subActive = route.page === 'shop' && route.category === subCat;
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              role="menuitem"
                              style={{ animationDelay: `${sIdx * 35}ms` }}
                              onClick={() => {
                                subCat
                                  ? navigate({ page: 'shop', category: subCat })
                                  : navigate({ page: 'shop' });
                                setOpenDropdownId(null);
                              }}
                              className={`animate-nav-item group/item w-full flex items-center justify-between text-left px-3.5 py-2 rounded-lg text-xs active:scale-[0.98] transition-all duration-150 ${
                                subActive
                                  ? 'bg-[#F2EDE4] text-[#1E3F2E] font-semibold'
                                  : 'text-[#282C28] hover:bg-[#FAF8F4] hover:text-[#1E3F2E]'
                              }`}
                            >
                              <span className="transition-transform duration-150 group-hover/item:translate-x-1">
                                {sub.label}
                              </span>
                              <span className="text-[11px] text-[#1E3F2E] opacity-0 -translate-x-1 transition-all duration-150 group-hover/item:opacity-100 group-hover/item:translate-x-0">
                                →
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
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
          <div className="lg:hidden bg-[#FAF8F4] border-t border-[#282C28]/10 px-4 py-4 space-y-1 max-h-[80vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => {
                navigate({ page: 'home' });
                setMobileMenuOpen(false);
              }}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#282C28] hover:bg-[#EFECE4]"
            >
              Home
            </button>

            {navItems.map((item) => {
              const hasSub = item.subItems.length > 0;
              const isExpanded = expandedMobileId === item.id;
              return (
                <div key={`m-${item.id}`} className="space-y-0.5">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        item.action();
                        setMobileMenuOpen(false);
                      }}
                      className="flex-1 text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#282C28] hover:bg-[#EFECE4]"
                    >
                      {item.label}
                    </button>
                    {hasSub && (
                      <button
                        type="button"
                        aria-label={`Expand ${item.label}`}
                        onClick={() => setExpandedMobileId(isExpanded ? null : item.id)}
                        className="p-2.5 rounded-lg text-[#5C645C] hover:bg-[#EFECE4]"
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                        />
                      </button>
                    )}
                  </div>
                  {hasSub && isExpanded && (
                    <div className="pl-5 pr-2 pb-1 space-y-0.5 border-l-2 border-[#244B37]/20 ml-4">
                      {item.subItems.map((sub) => {
                        const subCat = (sub.category || '').trim();
                        return (
                          <button
                            key={`m-${sub.id}`}
                            type="button"
                            onClick={() => {
                              subCat
                                ? navigate({ page: 'shop', category: subCat })
                                : navigate({ page: 'shop' });
                              setMobileMenuOpen(false);
                            }}
                            className="block w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-[#5C645C] hover:text-[#1E3F2E] hover:bg-[#EFECE4]"
                          >
                            {sub.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="pt-2 mt-2 border-t border-[#282C28]/10 space-y-1">
              {[
                { id: 'm-care', label: 'Plant Care Guide', action: () => navigate({ page: 'care' }) },
                { id: 'm-about', label: 'About Us', action: () => navigate({ page: 'about' }) },
                {
                  id: 'm-wish',
                  label: `Wishlist (${wishlistIds.length})`,
                  action: () => navigate({ page: 'wishlist' }),
                },
                {
                  id: 'm-acct',
                  label: user ? 'My Account' : 'Sign In / Register',
                  action: () => (user ? navigate({ page: 'account' }) : setIsAuthModalOpen(true)),
                },
              ].map((item) => (
                <button
                  key={item.id}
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
          </div>
        )}
      </header>
    </div>
  );
};
