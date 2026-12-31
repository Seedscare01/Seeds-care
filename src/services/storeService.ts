import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_INVENTORY,
  SEED_PRODUCTS,
  SEED_REVIEWS,
} from '../data/seedCatalog';
import { db, handleFirestoreError, OperationType, storage } from '../lib/firebase';
import {
  sanitizeExternalUrl,
  sanitizeImageUrl,
  validateImageUploadFile,
  verifyImageMagicBytes,
  withTimeout,
} from '../lib/security';
import { DEFAULT_SITE_CONTENT, mergeSiteContent } from '../data/defaultSiteContent';
import {
  CartItem,
  Category,
  Coupon,
  Customer,
  InventoryRecord,
  Order,
  OrderStatus,
  Product,
  Review,
  ShippingAddress,
  SiteContent,
  StoreSettings,
} from '../types/store';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  gstEnabled: true,
  gstRate: 12,
  gstLabel: 'GST',
  storeDiscountEnabled: false,
  storeDiscountType: 'percentage',
  storeDiscountValue: 0,
  storeDiscountLabel: 'Store Offer',
  freeShippingThreshold: 1999,
  standardShippingFee: 149,
  expressShippingFee: 249,
  razorpayEnabled: true,
  phonepeEnabled: true,
  codEnabled: true,
  paymentMode: (import.meta.env.VITE_PAYMENT_MODE === 'live' ? 'live' : 'test'),
  razorpayKeyId: (import.meta.env.VITE_RAZORPAY_KEY_ID || '').trim(),
  phonepeMerchantId: (import.meta.env.VITE_PHONEPE_MERCHANT_ID || '').trim(),
};

export function subscribeStoreSettings(onData: (settings: StoreSettings) => void) {
  const path = 'storeSettings/config';
  return onSnapshot(
    doc(db, 'storeSettings', 'config'),
    (snap) => {
      if (snap.exists()) {
        onData({ ...DEFAULT_STORE_SETTINGS, ...(snap.data() as Partial<StoreSettings>) });
      } else {
        onData(DEFAULT_STORE_SETTINGS);
      }
    },
    (error) => {
      onData(DEFAULT_STORE_SETTINGS);
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Logged structurally
      }
    }
  );
}

export async function adminSaveStoreSettings(settings: StoreSettings): Promise<void> {
  const path = 'storeSettings/config';
  const payload = {
    gstEnabled: Boolean(settings.gstEnabled),
    gstRate: Math.max(0, Math.min(28, Number(settings.gstRate) || 0)),
    gstLabel: (settings.gstLabel || 'GST').trim().slice(0, 40) || 'GST',
    storeDiscountEnabled: Boolean(settings.storeDiscountEnabled),
    storeDiscountType: settings.storeDiscountType === 'fixed' ? 'fixed' : 'percentage',
    storeDiscountValue: Math.max(0, Math.min(50000, Number(settings.storeDiscountValue) || 0)),
    storeDiscountLabel: (settings.storeDiscountLabel || 'Store Offer').trim().slice(0, 80),
    freeShippingThreshold: Math.max(0, Math.min(100000, Number(settings.freeShippingThreshold) || 0)),
    standardShippingFee: Math.max(0, Math.min(10000, Number(settings.standardShippingFee) || 0)),
    expressShippingFee: Math.max(0, Math.min(10000, Number(settings.expressShippingFee) || 0)),
    razorpayEnabled: Boolean(settings.razorpayEnabled),
    phonepeEnabled: Boolean(settings.phonepeEnabled),
    codEnabled: Boolean(settings.codEnabled),
    paymentMode: settings.paymentMode === 'live' ? 'live' : 'test',
    razorpayKeyId: (settings.razorpayKeyId || '').trim().slice(0, 80),
    phonepeMerchantId: (settings.phonepeMerchantId || '').trim().slice(0, 80),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'storeSettings', 'config'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// -----------------------------------------------------------------------------
// A-to-Z Site Content CMS (Public Read, Admin Write)
// -----------------------------------------------------------------------------
export function subscribeSiteContent(onData: (content: SiteContent) => void) {
  const path = 'siteContent/main';
  return onSnapshot(
    doc(db, 'siteContent', 'main'),
    (snap) => {
      if (snap.exists()) {
        onData(mergeSiteContent(snap.data() as Partial<SiteContent>));
      } else {
        onData(DEFAULT_SITE_CONTENT);
      }
    },
    (error) => {
      onData(DEFAULT_SITE_CONTENT);
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Logged structurally
      }
    }
  );
}

function clampStr(val: unknown, max: number, fallback = ''): string {
  const s = typeof val === 'string' ? val.trim() : fallback;
  return s.slice(0, max);
}

export async function adminSaveSiteContent(content: SiteContent): Promise<void> {
  const path = 'siteContent/main';
  const merged = mergeSiteContent(content);
  const sanitizePolicy = (pol: SiteContent['policies']['privacy']) => ({
    eyebrow: clampStr(pol.eyebrow, 80),
    title: clampStr(pol.title, 120, 'Policy'),
    lastUpdated: clampStr(pol.lastUpdated, 80),
    sections: (pol.sections || []).slice(0, 15).map((s) => ({
      heading: clampStr(s.heading, 140),
      body: clampStr(s.body, 2500),
    })),
  });

  const payload = {
    brand: {
      name: clampStr(merged.brand.name, 80, 'Seeds Care') || 'Seeds Care',
      tagline: clampStr(merged.brand.tagline, 140),
      legalName: clampStr(merged.brand.legalName, 140),
      guaranteeText: clampStr(merged.brand.guaranteeText, 120),
    },
    headerNav: (merged.headerNav || []).slice(0, 8).map((item, idx) => ({
      id: sanitizeId(item.id || `nav-${idx + 1}`),
      label: clampStr(item.label, 40, 'Link') || 'Link',
      category: clampStr(item.category, 64),
      subItems: (item.subItems || []).slice(0, 10).map((sub, sIdx) => ({
        id: sanitizeId(sub.id || `sub-${idx + 1}-${sIdx + 1}`),
        label: clampStr(sub.label, 40, 'Option') || 'Option',
        category: clampStr(sub.category, 64),
      })),
    })),
    announcement: {
      enabled: Boolean(merged.announcement.enabled),
      text: clampStr(merged.announcement.text, 240),
    },
    contact: {
      phone: clampStr(merged.contact.phone, 40),
      email: clampStr(merged.contact.email, 180),
      location: clampStr(merged.contact.location, 240),
      hours: clampStr(merged.contact.hours, 120),
    },
    social: {
      instagramHandle: clampStr(merged.social.instagramHandle, 80),
      instagramUrl: sanitizeExternalUrl(merged.social.instagramUrl) || '',
      facebookUrl: sanitizeExternalUrl(merged.social.facebookUrl) || '',
      youtubeUrl: sanitizeExternalUrl(merged.social.youtubeUrl) || '',
      pinterestUrl: sanitizeExternalUrl(merged.social.pinterestUrl) || '',
    },
    whatsapp: {
      enabled: Boolean(merged.whatsapp.enabled),
      phone: clampStr(merged.whatsapp.phone, 30),
      label: clampStr(merged.whatsapp.label, 60, 'Chat on WhatsApp'),
      message: clampStr(merged.whatsapp.message, 300),
    },
    hero: {
      eyebrow: clampStr(merged.hero.eyebrow, 100),
      headline: clampStr(merged.hero.headline, 160, 'Bring Nature Home.') || 'Bring Nature Home.',
      subheading: clampStr(merged.hero.subheading, 400),
      primaryCta: clampStr(merged.hero.primaryCta, 60),
      secondaryCta: clampStr(merged.hero.secondaryCta, 60),
      image: clampStr(merged.hero.image, 500),
      stats: (merged.hero.stats || []).slice(0, 4).map((st) => ({
        value: clampStr(st.value, 40),
        label: clampStr(st.label, 80),
      })),
    },
    sections: {
      categoriesEyebrow: clampStr(merged.sections.categoriesEyebrow, 80),
      categoriesTitle: clampStr(merged.sections.categoriesTitle, 100),
      bestSellersEyebrow: clampStr(merged.sections.bestSellersEyebrow, 80),
      bestSellersTitle: clampStr(merged.sections.bestSellersTitle, 100),
      newArrivalsEyebrow: clampStr(merged.sections.newArrivalsEyebrow, 80),
      newArrivalsTitle: clampStr(merged.sections.newArrivalsTitle, 100),
      stylingEyebrow: clampStr(merged.sections.stylingEyebrow, 80),
      stylingTitle: clampStr(merged.sections.stylingTitle, 100),
      reviewsEyebrow: clampStr(merged.sections.reviewsEyebrow, 80),
      reviewsTitle: clampStr(merged.sections.reviewsTitle, 100),
      reviewsRatingSummary: clampStr(merged.sections.reviewsRatingSummary, 140),
    },
    promo: {
      eyebrow: clampStr(merged.promo.eyebrow, 80),
      headline: clampStr(merged.promo.headline, 160),
      description: clampStr(merged.promo.description, 400),
      ctaLabel: clampStr(merged.promo.ctaLabel, 60),
      image: clampStr(merged.promo.image, 500),
    },
    whyChooseUs: (merged.whyChooseUs || []).slice(0, 6).map((p) => ({
      icon: p.icon || 'sprout',
      title: clampStr(p.title, 100),
      desc: clampStr(p.desc, 260),
    })),
    stylingInspiration: (merged.stylingInspiration || []).slice(0, 6).map((card, idx) => ({
      id: sanitizeId(card.id || `style-${idx + 1}`),
      room: clampStr(card.room, 80),
      caption: clampStr(card.caption, 220),
      image: clampStr(card.image, 500),
      suggestedCategory: clampStr(card.suggestedCategory, 64, 'Indoor Plants'),
    })),
    newsletter: {
      eyebrow: clampStr(merged.newsletter.eyebrow, 80),
      headline: clampStr(merged.newsletter.headline, 140),
      description: clampStr(merged.newsletter.description, 320),
      buttonLabel: clampStr(merged.newsletter.buttonLabel, 60),
      lookbookHandle: clampStr(merged.newsletter.lookbookHandle, 80),
      lookbookImages: (merged.newsletter.lookbookImages || [])
        .slice(0, 6)
        .map((img) => clampStr(img, 500))
        .filter(Boolean),
    },
    about: {
      eyebrow: clampStr(merged.about.eyebrow, 80),
      headline: clampStr(merged.about.headline, 160),
      paragraphs: (merged.about.paragraphs || [])
        .slice(0, 6)
        .map((p) => clampStr(p, 1200))
        .filter(Boolean),
      ctaLabel: clampStr(merged.about.ctaLabel, 60),
      image: clampStr(merged.about.image, 500),
    },
    careGuide: {
      eyebrow: clampStr(merged.careGuide.eyebrow, 80),
      headline: clampStr(merged.careGuide.headline, 160),
      description: clampStr(merged.careGuide.description, 500),
      primaryCta: clampStr(merged.careGuide.primaryCta, 60),
      secondaryCta: clampStr(merged.careGuide.secondaryCta, 60),
      image: clampStr(merged.careGuide.image, 500),
      guides: (merged.careGuide.guides || []).slice(0, 8).map((g, idx) => ({
        id: sanitizeId(g.id || `guide-${idx + 1}`),
        icon: g.icon || 'leaf',
        title: clampStr(g.title, 100),
        summary: clampStr(g.summary, 400),
        tips: (g.tips || []).slice(0, 6).map((t) => clampStr(t, 240)).filter(Boolean),
      })),
    },
    policies: {
      privacy: sanitizePolicy(merged.policies.privacy),
      terms: sanitizePolicy(merged.policies.terms),
      shipping: sanitizePolicy(merged.policies.shipping),
    },
    footer: {
      bio: clampStr(merged.footer.bio, 500),
      shopHeading: clampStr(merged.footer.shopHeading, 60),
      studioHeading: clampStr(merged.footer.studioHeading, 60),
      dispatchHeading: clampStr(merged.footer.dispatchHeading, 80),
      dispatchDescription: clampStr(merged.footer.dispatchDescription, 280),
      dispatchPlaceholder: clampStr(merged.footer.dispatchPlaceholder, 80),
      dispatchButton: clampStr(merged.footer.dispatchButton, 40),
      copyrightText: clampStr(merged.footer.copyrightText, 200),
      guaranteeText: clampStr(merged.footer.guaranteeText, 120),
    },
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'siteContent', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120) || `id-${Date.now()}`;
}

export function sanitizeSlug(raw: string): string {
  return (
    raw
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 130) || `item-${Date.now()}`
  );
}

// -----------------------------------------------------------------------------
// Storage Image Upload (with graceful fallback for unconfigured Storage rules)
// -----------------------------------------------------------------------------
export async function uploadProductImage(file: File, productId: string): Promise<string> {
  const check = validateImageUploadFile(file);
  if (!check.ok) {
    throw new Error(check.error);
  }
  const magicOk = await verifyImageMagicBytes(file);
  if (!magicOk) {
    throw new Error('File contents do not match a valid JPG, PNG, WebP, or GIF image.');
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
  const storageRef = ref(storage, `products/${sanitizeId(productId)}/${Date.now()}_${safeName}`);
  await withTimeout(
    uploadBytes(storageRef, file, { contentType: file.type }),
    15000,
    'Image upload'
  );
  return withTimeout(getDownloadURL(storageRef), 8000, 'Image URL lookup');
}

// -----------------------------------------------------------------------------
// Public Catalog Subscriptions & Reads
// -----------------------------------------------------------------------------
export function subscribeProducts(
  onData: (items: Product[]) => void,
  onError?: (err: unknown) => void
) {
  const path = 'products';
  return onSnapshot(
    query(collection(db, path), limit(100)),
    (snap) => {
      const items = snap.docs.map((d) => ({ ...(d.data() as Product), id: d.id }));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged structurally by handleFirestoreError
      }
    }
  );
}

export function subscribeCategories(
  onData: (items: Category[]) => void,
  onError?: (err: unknown) => void
) {
  const path = 'categories';
  return onSnapshot(
    query(collection(db, path), orderBy('displayOrder', 'asc'), limit(50)),
    (snap) => {
      const items = snap.docs.map((d) => ({ ...(d.data() as Category), id: d.id }));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged
      }
    }
  );
}

export function subscribeInventory(
  onData: (items: InventoryRecord[]) => void,
  onError?: (err: unknown) => void
) {
  const path = 'inventory';
  return onSnapshot(
    query(collection(db, path), limit(150)),
    (snap) => {
      onData(snap.docs.map((d) => ({ ...(d.data() as InventoryRecord), productId: d.id })));
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged
      }
    }
  );
}

export function subscribeApprovedReviews(
  onData: (items: Review[]) => void,
  onError?: (err: unknown) => void
) {
  const path = 'reviews';
  return onSnapshot(
    query(collection(db, path), where('status', '==', 'approved'), limit(100)),
    (snap) => {
      onData(snap.docs.map((d) => ({ ...(d.data() as Review), id: d.id })));
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged
      }
    }
  );
}

export function subscribeActiveCoupons(
  onData: (items: Coupon[]) => void,
  onError?: (err: unknown) => void
) {
  const path = 'coupons';
  return onSnapshot(
    query(collection(db, path), where('active', '==', true), limit(50)),
    (snap) => {
      onData(snap.docs.map((d) => ({ ...(d.data() as Coupon), id: d.id })));
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged
      }
    }
  );
}

// -----------------------------------------------------------------------------
// Customer Profile Sync
// -----------------------------------------------------------------------------
export async function syncCustomerProfile(
  uid: string,
  displayName: string,
  email: string
): Promise<Customer> {
  const path = `customers/${uid}`;
  const refDoc = doc(db, 'customers', uid);
  try {
    const snap = await getDoc(refDoc);
    if (snap.exists()) {
      return snap.data() as Customer;
    }
    const newCustomer: Customer = {
      uid,
      displayName: (displayName || email.split('@')[0] || 'Botanical Guest').slice(0, 120),
      email: email.slice(0, 180),
      phone: '',
      addresses: [],
      defaultAddressId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(refDoc, newCustomer);
    return newCustomer;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateCustomerProfile(
  uid: string,
  updates: {
    displayName: string;
    phone?: string;
    addresses?: ShippingAddress[];
    defaultAddressId?: string;
  }
): Promise<void> {
  const path = `customers/${uid}`;
  try {
    await updateDoc(doc(db, 'customers', uid), {
      displayName: updates.displayName.trim().slice(0, 120),
      phone: (updates.phone || '').trim().slice(0, 24),
      addresses: (updates.addresses || []).slice(0, 5),
      defaultAddressId: (updates.defaultAddressId || '').slice(0, 64),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// -----------------------------------------------------------------------------
// Persistent Cart & Wishlist
// -----------------------------------------------------------------------------
export async function fetchUserCart(uid: string): Promise<{ items: CartItem[]; couponCode: string } | null> {
  const path = `cart/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'cart', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      items: Array.isArray(data.items) ? (data.items as CartItem[]) : [],
      couponCode: typeof data.couponCode === 'string' ? data.couponCode : '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserCart(uid: string, items: CartItem[], couponCode = ''): Promise<void> {
  const path = `cart/${uid}`;
  const sanitizedItems = items.slice(0, 30).map((item) => ({
    productId: sanitizeId(item.productId),
    name: item.name.slice(0, 140),
    slug: item.slug.slice(0, 140),
    price: Number(item.price),
    image: item.image.slice(0, 1000),
    potMaterial: (item.potMaterial || '').slice(0, 64),
    quantity: Math.max(1, Math.min(99, Math.round(item.quantity))),
  }));
  try {
    const refDoc = doc(db, 'cart', uid);
    const snap = await getDoc(refDoc);
    if (snap.exists()) {
      await updateDoc(refDoc, {
        items: sanitizedItems,
        couponCode: couponCode.slice(0, 40),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(refDoc, {
        userId: uid,
        items: sanitizedItems,
        couponCode: couponCode.slice(0, 40),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserWishlist(uid: string): Promise<string[]> {
  const path = `wishlist/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'wishlist', uid));
    if (!snap.exists()) return [];
    const data = snap.data();
    return Array.isArray(data.productIds) ? (data.productIds as string[]) : [];
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserWishlist(uid: string, productIds: string[]): Promise<void> {
  const path = `wishlist/${uid}`;
  const cleanIds = Array.from(new Set(productIds.map(sanitizeId))).slice(0, 50);
  try {
    const refDoc = doc(db, 'wishlist', uid);
    const snap = await getDoc(refDoc);
    if (snap.exists()) {
      await updateDoc(refDoc, {
        productIds: cleanIds,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(refDoc, {
        userId: uid,
        productIds: cleanIds,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// -----------------------------------------------------------------------------
// Orders & Checkout
// -----------------------------------------------------------------------------
export async function placeOrder(
  orderInput: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>,
  idempotencyKey?: string
): Promise<Order> {
  const orderId = sanitizeId(
    idempotencyKey || `ord-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  );
  const path = `orders/${orderId}`;
  const orderRef = doc(db, 'orders', orderId);

  // Idempotency check: prevent duplicate order writes on retries or double-clicks
  try {
    const existingSnap = await withTimeout(getDoc(orderRef), 8000, 'Order lookup');
    if (existingSnap.exists()) {
      return existingSnap.data() as Order;
    }
  } catch {
    // Proceed to transactional create if lookup fails (create rule enforces ownership)
  }

  const safeItems = orderInput.items.slice(0, 30);
  const payload: Order = {
    ...orderInput,
    id: orderId,
    couponCode: (orderInput.couponCode || '').slice(0, 40),
    items: safeItems,
    status: 'confirmed',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await withTimeout(setDoc(orderRef, payload), 10000, 'Order creation');
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  // Transactionally decrement inventory per item (capped per security rules)
  await Promise.all(
    safeItems.map(async (item) => {
      try {
        const invRef = doc(db, 'inventory', item.productId);
        await runTransaction(db, async (tx) => {
          const invSnap = await tx.get(invRef);
          if (!invSnap.exists()) return;
          const current = invSnap.data() as InventoryRecord;
          const decrement = Math.max(1, Math.min(10, Math.round(item.quantity)));
          if (current.stockCount <= 0) return;
          const nextStock = Math.max(0, current.stockCount - decrement);
          if (nextStock < current.stockCount) {
            tx.update(invRef, {
              stockCount: nextStock,
              updatedAt: serverTimestamp(),
            });
          }
        });
      } catch {
        // Non-fatal if catalog inventory hasn't been seeded yet
      }
    })
  );

  // Increment coupon usage count if applied and exists in Firestore
  if (orderInput.couponCode) {
    try {
      const couponSnap = await getDocs(
        query(collection(db, 'coupons'), where('code', '==', orderInput.couponCode), limit(1))
      );
      if (!couponSnap.empty) {
        const cDoc = couponSnap.docs[0];
        await runTransaction(db, async (tx) => {
          const snap = await tx.get(cDoc.ref);
          if (!snap.exists()) return;
          const cData = snap.data() as Coupon;
          tx.update(cDoc.ref, {
            usageCount: (cData.usageCount || 0) + 1,
            updatedAt: serverTimestamp(),
          });
        });
      }
    } catch {
      // Non-fatal if seed coupon not yet persisted
    }
  }

  return payload;
}

export async function fetchUserOrders(uid: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const snap = await withTimeout(
      getDocs(query(collection(db, path), where('userId', '==', uid), limit(50))),
      10000,
      'User orders fetch'
    );
    return snap.docs.map((d) => d.data() as Order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function cancelCustomerOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// -----------------------------------------------------------------------------
// Reviews & Newsletter
// -----------------------------------------------------------------------------
export async function submitProductReview(input: {
  productId: string;
  userId: string;
  authorName: string;
  authorLocation?: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
}): Promise<Review> {
  const reviewId = sanitizeId(`rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const path = `reviews/${reviewId}`;
  const review: Review = {
    id: reviewId,
    productId: sanitizeId(input.productId),
    userId: sanitizeId(input.userId),
    authorName: input.authorName.trim().slice(0, 80),
    authorLocation: (input.authorLocation || 'India').trim().slice(0, 80),
    rating: Math.max(1, Math.min(5, Math.round(input.rating))),
    title: input.title.trim().slice(0, 120),
    comment: input.comment.trim().slice(0, 1200),
    verifiedPurchase: input.verifiedPurchase,
    status: 'approved',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'reviews', reviewId), review);
    return review;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function subscribeNewsletterEmail(email: string): Promise<void> {
  const subId = sanitizeId(email.toLowerCase());
  const path = `newsletter/${subId}`;
  try {
    await setDoc(doc(db, 'newsletter', subId), {
      email: email.trim().toLowerCase().slice(0, 180),
      subscribedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// -----------------------------------------------------------------------------
// Admin Services
// -----------------------------------------------------------------------------
export async function checkAdminAccess(uid: string, email?: string | null): Promise<boolean> {
  if (email === 'rk6349720@gmail.com') return true;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function seedCatalogToFirestore(): Promise<void> {
  const batch = writeBatch(db);
  for (const cat of SEED_CATEGORIES) {
    batch.set(doc(db, 'categories', cat.id), {
      ...cat,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  for (const prod of SEED_PRODUCTS) {
    batch.set(doc(db, 'products', prod.id), {
      ...prod,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  for (const inv of SEED_INVENTORY) {
    batch.set(doc(db, 'inventory', inv.productId), {
      ...inv,
      updatedAt: serverTimestamp(),
    });
  }
  for (const coupon of SEED_COUPONS) {
    batch.set(doc(db, 'coupons', coupon.id), {
      ...coupon,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'catalog-seed-batch');
  }

  // Reviews need parent product documents committed first (exists() check in rules)
  const reviewBatch = writeBatch(db);
  for (const rev of SEED_REVIEWS) {
    reviewBatch.set(doc(db, 'reviews', rev.id), {
      ...rev,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await reviewBatch.commit();
  } catch {
    // Non-fatal if seed review userId differs from current admin
  }
}

export async function adminUpsertProduct(product: Product, isNew: boolean): Promise<void> {
  const id = sanitizeId(product.id || `prod-${sanitizeSlug(product.name)}`);
  const path = `products/${id}`;
  const cleanProduct: Product = {
    ...product,
    id,
    slug: sanitizeSlug(product.slug || product.name),
    name: product.name.trim().slice(0, 140),
    category: product.category.trim().slice(0, 64),
    plantType: product.plantType.trim().slice(0, 64),
    price: Number(product.price),
    originalPrice: product.originalPrice ? Number(product.originalPrice) : null,
    rating: Number(product.rating || 4.8),
    reviewCount: Math.max(0, Math.round(product.reviewCount || 0)),
    badge: (product.badge || '').slice(0, 32),
    shortDescription: (product.shortDescription || '').slice(0, 280),
    description: (product.description || '').slice(0, 3000),
    images: product.images
      .map((u) => sanitizeImageUrl(u))
      .filter((u): u is string => Boolean(u))
      .slice(0, 8),
    stockCount: Math.max(0, Math.round(product.stockCount)),
    inStock: product.stockCount > 0 && product.inStock,
    createdAt: isNew ? serverTimestamp() : product.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'products', id), cleanProduct);
    } else {
      await updateDoc(doc(db, 'products', id), cleanProduct as unknown as Record<string, unknown>);
    }
    // Sync inventory document
    await setDoc(doc(db, 'inventory', id), {
      productId: id,
      sku: `VV-${id.slice(-4).toUpperCase()}`,
      stockCount: cleanProduct.stockCount,
      reorderThreshold: 8,
      warehouseLocation: 'Pune Greenhouse A',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function adminDeleteProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await withTimeout(deleteDoc(doc(db, 'products', productId)), 10000, 'Delete product');
    await withTimeout(deleteDoc(doc(db, 'inventory', productId)), 6000, 'Delete inventory').catch(
      () => {}
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminUpsertCategory(cat: Category, isNew: boolean): Promise<void> {
  const id = sanitizeId(cat.id || sanitizeSlug(cat.name));
  const path = `categories/${id}`;
  const cleanCat: Category = {
    ...cat,
    id,
    slug: sanitizeSlug(cat.slug || cat.name),
    name: cat.name.trim().slice(0, 64),
    description: cat.description.trim().slice(0, 240),
    image: sanitizeImageUrl(cat.image) || '',
    displayOrder: Math.max(0, Math.round(cat.displayOrder)),
    createdAt: isNew ? serverTimestamp() : cat.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'categories', id), cleanCat);
    } else {
      await updateDoc(doc(db, 'categories', id), cleanCat as unknown as Record<string, unknown>);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function adminDeleteCategory(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await withTimeout(deleteDoc(doc(db, 'categories', categoryId)), 10000, 'Delete category');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminUpdateInventory(inv: InventoryRecord): Promise<void> {
  const path = `inventory/${inv.productId}`;
  try {
    await setDoc(doc(db, 'inventory', inv.productId), {
      productId: inv.productId,
      sku: inv.sku.slice(0, 40),
      stockCount: Math.max(0, Math.round(inv.stockCount)),
      reorderThreshold: Math.max(0, Math.round(inv.reorderThreshold)),
      warehouseLocation: inv.warehouseLocation.slice(0, 80),
      updatedAt: serverTimestamp(),
    });
    // Also mirror stockCount onto product doc if it exists
    const prodSnap = await getDoc(doc(db, 'products', inv.productId));
    if (prodSnap.exists()) {
      await updateDoc(doc(db, 'products', inv.productId), {
        stockCount: Math.max(0, Math.round(inv.stockCount)),
        inStock: inv.stockCount > 0,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminFetchAllOrders(): Promise<Order[]> {
  const path = 'orders';
  try {
    const snap = await withTimeout(
      getDocs(query(collection(db, path), limit(200))),
      10000,
      'Admin orders fetch'
    );
    return snap.docs.map((d) => ({ ...(d.data() as Order), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminFetchAllCustomers(): Promise<Customer[]> {
  const path = 'customers';
  try {
    const snap = await withTimeout(
      getDocs(query(collection(db, path), limit(200))),
      10000,
      'Admin customers fetch'
    );
    return snap.docs.map((d) => ({ ...(d.data() as Customer), uid: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminFetchAllCoupons(): Promise<Coupon[]> {
  const path = 'coupons';
  try {
    const snap = await withTimeout(
      getDocs(query(collection(db, path), limit(100))),
      10000,
      'Admin coupons fetch'
    );
    return snap.docs.map((d) => ({ ...(d.data() as Coupon), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpsertCoupon(coupon: Coupon, isNew: boolean): Promise<void> {
  const id = sanitizeId(coupon.id || `coupon-${coupon.code.toLowerCase()}`);
  const path = `coupons/${id}`;
  const cleanCoupon: Coupon = {
    ...coupon,
    id,
    code: coupon.code.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32),
    description: coupon.description.slice(0, 200),
    discountValue: Number(coupon.discountValue),
    minOrderAmount: Number(coupon.minOrderAmount || 0),
    maxDiscountAmount: Number(coupon.maxDiscountAmount || 5000),
    usageCount: Math.max(0, Math.round(coupon.usageCount || 0)),
    createdAt: isNew ? serverTimestamp() : coupon.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'coupons', id), cleanCoupon);
    } else {
      await updateDoc(doc(db, 'coupons', id), cleanCoupon as unknown as Record<string, unknown>);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function adminDeleteCoupon(couponId: string): Promise<void> {
  const path = `coupons/${couponId}`;
  try {
    await withTimeout(deleteDoc(doc(db, 'coupons', couponId)), 10000, 'Delete coupon');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminFetchAllReviews(): Promise<Review[]> {
  const path = 'reviews';
  try {
    const snap = await withTimeout(
      getDocs(query(collection(db, path), limit(200))),
      10000,
      'Admin reviews fetch'
    );
    return snap.docs.map((d) => ({ ...(d.data() as Review), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateReviewStatus(
  reviewId: string,
  status: 'approved' | 'pending' | 'rejected'
): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpsertReview(review: Review, isNew: boolean): Promise<void> {
  const id = sanitizeId(review.id || `rev-${Date.now()}`);
  const path = `reviews/${id}`;
  const cleanReview: Review = {
    id,
    productId: sanitizeId(review.productId || 'monstera-deliciosa'),
    userId: sanitizeId(review.userId || 'admin-curated'),
    authorName: clampStr(review.authorName, 80, 'Customer') || 'Customer',
    authorLocation: clampStr(review.authorLocation || '', 80),
    rating: Math.max(1, Math.min(5, Math.round(Number(review.rating) || 5))),
    title: clampStr(review.title, 120, 'Wonderful plant') || 'Wonderful plant',
    comment: clampStr(review.comment, 1200, 'Healthy plant and safe packaging.') || 'Healthy plant and safe packaging.',
    verifiedPurchase: Boolean(review.verifiedPurchase),
    status: review.status || 'approved',
    createdAt: isNew ? serverTimestamp() : review.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'reviews', id), cleanReview);
    } else {
      await updateDoc(doc(db, 'reviews', id), cleanReview as unknown as Record<string, unknown>);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function adminDeleteReview(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await withTimeout(deleteDoc(doc(db, 'reviews', reviewId)), 10000, 'Delete review');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
