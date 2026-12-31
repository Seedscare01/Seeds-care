export type LightRequirement = 'Bright Indirect' | 'Direct Sun' | 'Low Light' | 'N/A';
export type MaintenanceLevel = 'Easy' | 'Moderate' | 'Expert' | 'Zero Care';

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: string;
  plantType: string;
  price: number;
  originalPrice?: number | null;
  rating: number;
  reviewCount: number;
  badge?: string;
  shortDescription: string;
  description: string;
  images: string[];
  lightRequirement: LightRequirement;
  maintenanceLevel: MaintenanceLevel;
  potMaterial: string;
  dimensions: string;
  potDimensions: string;
  wateringGuide: string;
  careTips: string;
  petFriendly: boolean;
  featured: boolean;
  inStock: boolean;
  stockCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  displayOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ShippingAddress {
  id?: string;
  label?: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface Customer {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  addresses?: ShippingAddress[];
  defaultAddressId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  productId: string;
  name: string;
  slug: string;
  price: number;
  image: string;
  potMaterial?: string;
  quantity: number;
}

export type OrderStatus = 'confirmed' | 'packed' | 'shipped' | 'delivered' | 'cancelled';
export type PaymentMethod = 'razorpay' | 'phonepe' | 'upi' | 'card' | 'cod';
export type PaymentGateway = 'razorpay' | 'phonepe' | 'cod';
export type DeliveryOption = 'standard' | 'express';

export interface StoreSettings {
  gstEnabled: boolean;
  gstRate: number;
  gstLabel: string;
  storeDiscountEnabled: boolean;
  storeDiscountType: 'percentage' | 'fixed';
  storeDiscountValue: number;
  storeDiscountLabel?: string;
  freeShippingThreshold: number;
  standardShippingFee: number;
  expressShippingFee: number;
  razorpayEnabled: boolean;
  phonepeEnabled: boolean;
  codEnabled: boolean;
  paymentMode: 'test' | 'live';
  razorpayKeyId?: string;
  phonepeMerchantId?: string;
  updatedAt?: unknown;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: ShippingAddress;
  deliveryOption: DeliveryOption;
  paymentMethod: PaymentMethod;
  paymentGateway?: PaymentGateway;
  transactionId?: string;
  paymentStatus: 'paid' | 'pending_cod' | 'refunded';
  items: CartItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  shippingCost: number;
  gstRate?: number;
  taxAmount: number;
  totalAmount: number;
  status: OrderStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  authorLocation?: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  status: 'approved' | 'pending' | 'rejected';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InventoryRecord {
  productId: string;
  sku: string;
  stockCount: number;
  reorderThreshold: number;
  warehouseLocation: string;
  updatedAt?: unknown;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount: number;
  active: boolean;
  usageCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type: 'success' | 'error' | 'info';
}

export type CareGuideIconKey = 'sun' | 'droplets' | 'wind' | 'leaf' | 'sprout' | 'shield';
export type PillarIconKey = 'sprout' | 'shield' | 'package' | 'book' | 'leaf' | 'sun';

export interface HeroStat {
  value: string;
  label: string;
}

export interface WhyChooseUsPillar {
  icon: PillarIconKey;
  title: string;
  desc: string;
}

export interface StylingInspirationCard {
  id: string;
  room: string;
  caption: string;
  image: string;
  suggestedCategory: string;
}

export interface CareGuideCard {
  id: string;
  icon: CareGuideIconKey;
  title: string;
  summary: string;
  tips: string[];
}

export interface PolicyClause {
  heading: string;
  body: string;
}

export interface PolicyDocument {
  eyebrow: string;
  title: string;
  lastUpdated: string;
  sections: PolicyClause[];
}

export interface HeaderNavSubItem {
  id: string;
  label: string;
  category: string;
}

export interface HeaderNavItem {
  id: string;
  label: string;
  category: string;
  subItems?: HeaderNavSubItem[];
}

export interface SiteContent {
  brand: {
    name: string;
    tagline: string;
    legalName: string;
    guaranteeText: string;
  };
  headerNav: HeaderNavItem[];
  announcement: {
    enabled: boolean;
    text: string;
  };
  contact: {
    phone: string;
    email: string;
    location: string;
    hours: string;
  };
  social: {
    instagramHandle: string;
    instagramUrl: string;
    facebookUrl: string;
    youtubeUrl: string;
    pinterestUrl: string;
  };
  whatsapp: {
    enabled: boolean;
    phone: string;
    label: string;
    message: string;
  };
  hero: {
    eyebrow: string;
    headline: string;
    subheading: string;
    primaryCta: string;
    secondaryCta: string;
    image: string;
    stats: HeroStat[];
  };
  sections: {
    categoriesEyebrow: string;
    categoriesTitle: string;
    bestSellersEyebrow: string;
    bestSellersTitle: string;
    newArrivalsEyebrow: string;
    newArrivalsTitle: string;
    stylingEyebrow: string;
    stylingTitle: string;
    reviewsEyebrow: string;
    reviewsTitle: string;
    reviewsRatingSummary: string;
  };
  promo: {
    eyebrow: string;
    headline: string;
    description: string;
    ctaLabel: string;
    image: string;
  };
  whyChooseUs: WhyChooseUsPillar[];
  stylingInspiration: StylingInspirationCard[];
  newsletter: {
    eyebrow: string;
    headline: string;
    description: string;
    buttonLabel: string;
    lookbookHandle: string;
    lookbookImages: string[];
  };
  about: {
    eyebrow: string;
    headline: string;
    paragraphs: string[];
    ctaLabel: string;
    image: string;
  };
  careGuide: {
    eyebrow: string;
    headline: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
    image: string;
    guides: CareGuideCard[];
  };
  policies: {
    privacy: PolicyDocument;
    terms: PolicyDocument;
    shipping: PolicyDocument;
  };
  footer: {
    bio: string;
    shopHeading: string;
    studioHeading: string;
    dispatchHeading: string;
    dispatchDescription: string;
    dispatchPlaceholder: string;
    dispatchButton: string;
    copyrightText: string;
    guaranteeText: string;
  };
  updatedAt?: unknown;
}

export type RoutePath =
  | { page: 'home' }
  | { page: 'shop'; category?: string; query?: string }
  | { page: 'product'; slug: string }
  | { page: 'checkout' }
  | { page: 'wishlist' }
  | { page: 'account' }
  | { page: 'care' }
  | { page: 'about' }
  | { page: 'admin' }
  | { page: 'info'; topic: 'shipping' | 'privacy' | 'terms' };
