import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { DEFAULT_SITE_CONTENT, mergeSiteContent } from '../data/defaultSiteContent';
import { auth, googleAuthProvider } from '../lib/firebase';
import {
  adminSaveSiteContent,
  adminSaveStoreSettings,
  checkAdminAccess,
  DEFAULT_STORE_SETTINGS,
  fetchUserCart,
  fetchUserWishlist,
  saveUserCart,
  saveUserWishlist,
  subscribeActiveCoupons,
  subscribeApprovedReviews,
  subscribeCategories,
  subscribeInventory,
  subscribeProducts,
  subscribeSiteContent,
  subscribeStoreSettings,
  syncCustomerProfile,
} from '../services/storeService';
import {
  CartItem,
  Category,
  Coupon,
  Customer,
  InventoryRecord,
  Product,
  Review,
  RoutePath,
  SiteContent,
  StoreSettings,
  ToastMessage,
} from '../types/store';

interface StoreContextValue {
  route: RoutePath;
  navigate: (next: RoutePath) => void;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  customerProfile: Customer | null;
  refreshCustomerProfile: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  products: Product[];
  categories: Category[];
  inventoryMap: Record<string, InventoryRecord>;
  coupons: Coupon[];
  reviews: Review[];
  catalogLoading: boolean;
  removeProductLocally: (productId: string) => void;
  restoreProductLocally: (product: Product) => void;
  removeCategoryLocally: (categoryId: string) => void;
  restoreCategoryLocally: (category: Category) => void;
  removeCouponLocally: (couponId: string) => void;
  removeReviewLocally: (reviewId: string) => void;
  storeSettings: StoreSettings;
  updateLocalStoreSettings: (patch: Partial<StoreSettings>) => void;
  persistStoreSettings: (next: StoreSettings) => Promise<void>;
  siteContent: SiteContent;
  persistSiteContent: (next: SiteContent) => Promise<void>;
  resetSiteContent: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  appliedCoupon: Coupon | null;
  storeDiscountAmount: number;
  couponDiscountAmount: number;
  discountAmount: number;
  effectiveGstRate: number;
  addToCart: (product: Product, quantity?: number, openDrawer?: boolean) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  applyCouponCode: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  pushToast: (title: string, description?: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const GUEST_CART_KEY = 'vv_guest_cart_v1';
const GUEST_WISHLIST_KEY = 'vv_guest_wishlist_v1';

function parseHashRoute(): RoutePath {
  const hash = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = hash.split('?');
  const params = new URLSearchParams(queryPart || '');

  if (pathPart === '/' || pathPart === '') return { page: 'home' };
  if (pathPart === '/shop') {
    return {
      page: 'shop',
      category: params.get('category') || undefined,
      query: params.get('q') || undefined,
    };
  }
  if (pathPart.startsWith('/product/')) {
    return { page: 'product', slug: decodeURIComponent(pathPart.replace('/product/', '')) };
  }
  if (pathPart === '/checkout') return { page: 'checkout' };
  if (pathPart === '/wishlist') return { page: 'wishlist' };
  if (pathPart === '/account') return { page: 'account' };
  if (pathPart === '/care') return { page: 'care' };
  if (pathPart === '/about') return { page: 'about' };
  if (pathPart === '/admin') return { page: 'admin' };
  if (pathPart === '/shipping') return { page: 'info', topic: 'shipping' };
  if (pathPart === '/privacy') return { page: 'info', topic: 'privacy' };
  if (pathPart === '/terms') return { page: 'info', topic: 'terms' };
  return { page: 'home' };
}

function buildHash(route: RoutePath): string {
  switch (route.page) {
    case 'home':
      return '#/';
    case 'shop': {
      const p = new URLSearchParams();
      if (route.category) p.set('category', route.category);
      if (route.query) p.set('q', route.query);
      const qs = p.toString();
      return qs ? `#/shop?${qs}` : '#/shop';
    }
    case 'product':
      return `#/product/${encodeURIComponent(route.slug)}`;
    case 'checkout':
      return '#/checkout';
    case 'wishlist':
      return '#/wishlist';
    case 'account':
      return '#/account';
    case 'care':
      return '#/care';
    case 'about':
      return '#/about';
    case 'admin':
      return '#/admin';
    case 'info':
      return `#/${route.topic}`;
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<RoutePath>(() => parseHashRoute());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [customerProfile, setCustomerProfile] = useState<Customer | null>(null);

  const [firestoreProducts, setFirestoreProducts] = useState<Product[] | null>(null);
  const [firestoreCategories, setFirestoreCategories] = useState<Category[] | null>(null);
  const [firestoreInventory, setFirestoreInventory] = useState<InventoryRecord[] | null>(null);
  const [firestoreCoupons, setFirestoreCoupons] = useState<Coupon[] | null>(null);
  const [firestoreReviews, setFirestoreReviews] = useState<Review[] | null>(null);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() => {
    try {
      const saved = localStorage.getItem('sc_store_settings_v1');
      return saved
        ? { ...DEFAULT_STORE_SETTINGS, ...(JSON.parse(saved) as Partial<StoreSettings>) }
        : DEFAULT_STORE_SETTINGS;
    } catch {
      return DEFAULT_STORE_SETTINGS;
    }
  });
  const [siteContent, setSiteContent] = useState<SiteContent>(() => {
    try {
      const saved = localStorage.getItem('sc_site_content_v1');
      return saved
        ? mergeSiteContent(JSON.parse(saved) as Partial<SiteContent>)
        : DEFAULT_SITE_CONTENT;
    } catch {
      return DEFAULT_SITE_CONTENT;
    }
  });
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_CART_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [couponCode, setCouponCode] = useState<string>('');
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (title: string, description?: string, type: ToastMessage['type'] = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, title, description, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback((next: RoutePath) => {
    const hash = buildHash(next);
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    } else {
      setRoute(next);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Subscribe to public Firestore collections with resilient seed fallback
  useEffect(() => {
    const unsubProducts = subscribeProducts(
      (items) => {
        setFirestoreProducts(items);
        setCatalogLoading(false);
      },
      () => {
        setFirestoreProducts((prev) => prev ?? []);
        setCatalogLoading(false);
      }
    );
    const unsubCats = subscribeCategories(
      (items) => setFirestoreCategories(items),
      () => setFirestoreCategories((prev) => prev ?? [])
    );
    const unsubInv = subscribeInventory(
      (items) => setFirestoreInventory(items),
      () => setFirestoreInventory((prev) => prev ?? [])
    );
    const unsubReviews = subscribeApprovedReviews(
      (items) => setFirestoreReviews(items),
      () => setFirestoreReviews((prev) => prev ?? [])
    );
    const unsubCoupons = subscribeActiveCoupons(
      (items) => setFirestoreCoupons(items),
      () => setFirestoreCoupons((prev) => prev ?? [])
    );
    const unsubSettings = subscribeStoreSettings((remote) => {
      setStoreSettings(remote);
      try {
        localStorage.setItem('sc_store_settings_v1', JSON.stringify(remote));
      } catch {
        // ignore storage quota
      }
    });
    const unsubSiteContent = subscribeSiteContent((remote) => {
      setSiteContent(remote);
      try {
        localStorage.setItem('sc_site_content_v1', JSON.stringify(remote));
      } catch {
        // ignore storage quota
      }
    });

    const timer = setTimeout(() => setCatalogLoading(false), 1800);

    return () => {
      clearTimeout(timer);
      unsubProducts();
      unsubCats();
      unsubInv();
      unsubReviews();
      unsubCoupons();
      unsubSettings();
      unsubSiteContent();
    };
  }, []);

  useEffect(() => {
    if (siteContent.brand.name) {
      document.title = `${siteContent.brand.name} — ${siteContent.brand.tagline || 'Plants & Ceramic Planters'}`;
    }
  }, [siteContent.brand.name, siteContent.brand.tagline]);

  // Auth listener & user state hydration
  const refreshCustomerProfile = useCallback(async () => {
    const current = auth.currentUser;
    if (!current || !current.email) return;
    const profile = await syncCustomerProfile(
      current.uid,
      current.displayName || 'Botanical Guest',
      current.email
    );
    setCustomerProfile(profile);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser && nextUser.email) {
        try {
          const [profile, adminFlag, remoteCart, remoteWishlist] = await Promise.all([
            syncCustomerProfile(nextUser.uid, nextUser.displayName || 'Botanical Guest', nextUser.email),
            checkAdminAccess(nextUser.uid, nextUser.email),
            fetchUserCart(nextUser.uid),
            fetchUserWishlist(nextUser.uid),
          ]);
          setCustomerProfile(profile);
          setIsAdmin(adminFlag);

          // Merge guest cart with remote Firestore cart
          setCart((prevGuestCart) => {
            const merged = [...(remoteCart?.items || [])];
            for (const gItem of prevGuestCart) {
              const existingIdx = merged.findIndex((m) => m.productId === gItem.productId);
              if (existingIdx >= 0) {
                merged[existingIdx] = {
                  ...merged[existingIdx],
                  quantity: Math.max(merged[existingIdx].quantity, gItem.quantity),
                };
              } else {
                merged.push(gItem);
              }
            }
            if (merged.length > 0) {
              void saveUserCart(nextUser.uid, merged, remoteCart?.couponCode || '');
            }
            return merged;
          });
          if (remoteCart?.couponCode) {
            setCouponCode(remoteCart.couponCode);
          }

          // Merge wishlist
          setWishlistIds((prevGuest) => {
            const combined = Array.from(new Set([...remoteWishlist, ...prevGuest]));
            if (combined.length > remoteWishlist.length) {
              void saveUserWishlist(nextUser.uid, combined);
            }
            return combined;
          });
        } catch {
          // Handled safely without breaking session
        }
      } else {
        setCustomerProfile(null);
        setIsAdmin(false);
      }
    });
    return () => unsub();
  }, []);

  // Persist guest cart & wishlist locally
  useEffect(() => {
    try {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds]);

  const products = useMemo(() => firestoreProducts ?? [], [firestoreProducts]);

  const categories = useMemo(() => firestoreCategories ?? [], [firestoreCategories]);

  const inventoryMap = useMemo(() => {
    const source = firestoreInventory ?? [];
    const map: Record<string, InventoryRecord> = {};
    for (const inv of source) {
      map[inv.productId] = inv;
    }
    return map;
  }, [firestoreInventory]);

  const coupons = useMemo(() => firestoreCoupons ?? [], [firestoreCoupons]);

  const reviews = useMemo(() => firestoreReviews ?? [], [firestoreReviews]);

  const removeProductLocally = useCallback((productId: string) => {
    setFirestoreProducts((prev) => (prev ? prev.filter((p) => p.id !== productId) : prev));
    setFirestoreInventory((prev) => (prev ? prev.filter((i) => i.productId !== productId) : prev));
  }, []);

  const restoreProductLocally = useCallback((product: Product) => {
    setFirestoreProducts((prev) => {
      if (!prev) return [product];
      if (prev.some((p) => p.id === product.id)) return prev;
      return [product, ...prev];
    });
  }, []);

  const removeCategoryLocally = useCallback((categoryId: string) => {
    setFirestoreCategories((prev) => (prev ? prev.filter((c) => c.id !== categoryId) : prev));
  }, []);

  const restoreCategoryLocally = useCallback((category: Category) => {
    setFirestoreCategories((prev) => {
      if (!prev) return [category];
      if (prev.some((c) => c.id === category.id)) return prev;
      return [...prev, category].sort((a, b) => a.displayOrder - b.displayOrder);
    });
  }, []);

  const removeCouponLocally = useCallback((couponId: string) => {
    setFirestoreCoupons((prev) => (prev ? prev.filter((c) => c.id !== couponId) : prev));
  }, []);

  const removeReviewLocally = useCallback((reviewId: string) => {
    setFirestoreReviews((prev) => (prev ? prev.filter((r) => r.id !== reviewId) : prev));
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleAuthProvider);
      setIsAuthModalOpen(false);
      pushToast('Welcome to Seeds Care', 'Your account and saved bag are synced.');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to complete sign-in.';
      pushToast('Sign-in cancelled', msg, 'error');
    }
  }, [pushToast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setCustomerProfile(null);
    setIsAdmin(false);
    pushToast('Signed out', 'See you again soon.', 'info');
  }, [pushToast]);

  const addToCart = useCallback(
    (product: Product, quantity = 1, openDrawer = true) => {
      const liveStock = inventoryMap[product.id]?.stockCount ?? product.stockCount;
      if (!product.inStock || liveStock <= 0) {
        pushToast('Currently out of stock', `${product.name} will be restocked soon.`, 'error');
        return;
      }

      setCart((prev) => {
        const existing = prev.find((i) => i.productId === product.id);
        let next: CartItem[];
        if (existing) {
          const targetQty = Math.min(liveStock, existing.quantity + quantity);
          next = prev.map((i) => (i.productId === product.id ? { ...i, quantity: targetQty } : i));
        } else {
          next = [
            ...prev,
            {
              productId: product.id,
              name: product.name,
              slug: product.slug,
              price: product.price,
              image: product.images[0] || '',
              potMaterial: product.potMaterial,
              quantity: Math.min(liveStock, Math.max(1, quantity)),
            },
          ];
        }
        if (auth.currentUser) {
          void saveUserCart(auth.currentUser.uid, next, couponCode);
        }
        return next;
      });

      pushToast('Added to bag', `${product.name} (${quantity})`);
      if (openDrawer) setIsCartOpen(true);
    },
    [couponCode, inventoryMap, pushToast]
  );

  const updateCartQuantity = useCallback(
    (productId: string, quantity: number) => {
      setCart((prev) => {
        const next =
          quantity <= 0
            ? prev.filter((i) => i.productId !== productId)
            : prev.map((i) => (i.productId === productId ? { ...i, quantity } : i));
        if (auth.currentUser) {
          void saveUserCart(auth.currentUser.uid, next, couponCode);
        }
        return next;
      });
    },
    [couponCode]
  );

  const removeFromCart = useCallback(
    (productId: string) => {
      setCart((prev) => {
        const next = prev.filter((i) => i.productId !== productId);
        if (auth.currentUser) {
          void saveUserCart(auth.currentUser.uid, next, couponCode);
        }
        return next;
      });
    },
    [couponCode]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setCouponCode('');
    if (auth.currentUser) {
      void saveUserCart(auth.currentUser.uid, [], '');
    }
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const appliedCoupon = useMemo(() => {
    if (!couponCode) return null;
    return coupons.find((c) => c.code.toUpperCase() === couponCode.toUpperCase() && c.active) || null;
  }, [couponCode, coupons]);

  const storeDiscountAmount = useMemo(() => {
    if (!storeSettings.storeDiscountEnabled || storeSettings.storeDiscountValue <= 0 || cartSubtotal <= 0) {
      return 0;
    }
    if (storeSettings.storeDiscountType === 'percentage') {
      const pct = Math.min(90, Math.max(0, storeSettings.storeDiscountValue));
      return Math.round((cartSubtotal * pct) / 100);
    }
    return Math.min(Math.round(storeSettings.storeDiscountValue), cartSubtotal);
  }, [cartSubtotal, storeSettings]);

  const couponDiscountAmount = useMemo(() => {
    if (!appliedCoupon || cartSubtotal < appliedCoupon.minOrderAmount) return 0;
    if (appliedCoupon.discountType === 'percentage') {
      const raw = Math.round((cartSubtotal * appliedCoupon.discountValue) / 100);
      return Math.min(raw, appliedCoupon.maxDiscountAmount || raw);
    }
    return Math.min(appliedCoupon.discountValue, cartSubtotal);
  }, [appliedCoupon, cartSubtotal]);

  const discountAmount = useMemo(
    () => Math.min(cartSubtotal, storeDiscountAmount + couponDiscountAmount),
    [cartSubtotal, couponDiscountAmount, storeDiscountAmount]
  );

  const effectiveGstRate = useMemo(
    () => (storeSettings.gstEnabled ? Math.max(0, Math.min(28, Number(storeSettings.gstRate) || 0)) : 0),
    [storeSettings.gstEnabled, storeSettings.gstRate]
  );

  const updateLocalStoreSettings = useCallback(
    (patch: Partial<StoreSettings>) => {
      if (!isAdmin) return;
      setStoreSettings((prev) => {
        const next = { ...prev, ...patch };
        try {
          localStorage.setItem('sc_store_settings_v1', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [isAdmin]
  );

  const persistStoreSettings = useCallback(
    async (next: StoreSettings) => {
      if (!isAdmin) return;
      setStoreSettings(next);
      try {
        localStorage.setItem('sc_store_settings_v1', JSON.stringify(next));
      } catch {
        // ignore
      }
      await adminSaveStoreSettings(next);
    },
    [isAdmin]
  );

  const persistSiteContent = useCallback(
    async (next: SiteContent) => {
      if (!isAdmin) return;
      const merged = mergeSiteContent(next);
      setSiteContent(merged);
      try {
        localStorage.setItem('sc_site_content_v1', JSON.stringify(merged));
      } catch {
        // ignore
      }
      await adminSaveSiteContent(merged);
    },
    [isAdmin]
  );

  const resetSiteContent = useCallback(async () => {
    if (!isAdmin) return;
    setSiteContent(DEFAULT_SITE_CONTENT);
    try {
      localStorage.setItem('sc_site_content_v1', JSON.stringify(DEFAULT_SITE_CONTENT));
    } catch {
      // ignore
    }
    await adminSaveSiteContent(DEFAULT_SITE_CONTENT);
  }, [isAdmin]);

  const applyCouponCode = useCallback(
    (rawCode: string): { ok: boolean; message: string } => {
      const normalized = rawCode.trim().toUpperCase();
      if (!normalized) return { ok: false, message: 'Enter a promo code.' };
      const match = coupons.find((c) => c.code.toUpperCase() === normalized && c.active);
      if (!match) return { ok: false, message: 'Promo code is invalid or expired.' };
      if (cartSubtotal < match.minOrderAmount) {
        return {
          ok: false,
          message: `Minimum order of ₹${match.minOrderAmount.toLocaleString('en-IN')} required for ${match.code}.`,
        };
      }
      setCouponCode(match.code);
      if (auth.currentUser) {
        void saveUserCart(auth.currentUser.uid, cart, match.code);
      }
      return { ok: true, message: `${match.code} applied — ${match.description}` };
    },
    [cart, cartSubtotal, coupons]
  );

  const removeCoupon = useCallback(() => {
    setCouponCode('');
    if (auth.currentUser) {
      void saveUserCart(auth.currentUser.uid, cart, '');
    }
  }, [cart]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        if (auth.currentUser) {
          void saveUserWishlist(auth.currentUser.uid, next);
        }
        pushToast(
          exists ? 'Removed from wishlist' : 'Saved to wishlist',
          exists ? undefined : 'View your saved pieces anytime.',
          'info'
        );
        return next;
      });
    },
    [pushToast]
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      route,
      navigate,
      user,
      authReady,
      isAdmin,
      customerProfile,
      refreshCustomerProfile,
      signInWithGoogle,
      signOutUser,
      products,
      categories,
      inventoryMap,
      coupons,
      reviews,
      catalogLoading,
      removeProductLocally,
      restoreProductLocally,
      removeCategoryLocally,
      restoreCategoryLocally,
      removeCouponLocally,
      removeReviewLocally,
      storeSettings,
      updateLocalStoreSettings,
      persistStoreSettings,
      siteContent,
      persistSiteContent,
      resetSiteContent,
      cart,
      cartCount,
      cartSubtotal,
      appliedCoupon,
      storeDiscountAmount,
      couponDiscountAmount,
      discountAmount,
      effectiveGstRate,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      applyCouponCode,
      removeCoupon,
      wishlistIds,
      toggleWishlist,
      isCartOpen,
      setIsCartOpen,
      isAuthModalOpen,
      setIsAuthModalOpen,
      isSearchOpen,
      setIsSearchOpen,
      toasts,
      pushToast,
      dismissToast,
    }),
    [
      route,
      navigate,
      user,
      authReady,
      isAdmin,
      customerProfile,
      refreshCustomerProfile,
      signInWithGoogle,
      signOutUser,
      products,
      categories,
      inventoryMap,
      coupons,
      reviews,
      catalogLoading,
      removeProductLocally,
      restoreProductLocally,
      removeCategoryLocally,
      restoreCategoryLocally,
      removeCouponLocally,
      removeReviewLocally,
      storeSettings,
      updateLocalStoreSettings,
      persistStoreSettings,
      siteContent,
      persistSiteContent,
      resetSiteContent,
      cart,
      cartCount,
      cartSubtotal,
      appliedCoupon,
      storeDiscountAmount,
      couponDiscountAmount,
      discountAmount,
      effectiveGstRate,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      applyCouponCode,
      removeCoupon,
      wishlistIds,
      toggleWishlist,
      isCartOpen,
      isAuthModalOpen,
      isSearchOpen,
      toasts,
      pushToast,
      dismissToast,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
