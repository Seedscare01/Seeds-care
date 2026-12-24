import { IMG, STYLING_INSPIRATIONS } from './seedCatalog';
import { SiteContent } from '../types/store';

export const DEFAULT_SITE_CONTENT: SiteContent = {
  brand: {
    name: 'Seeds Care',
    tagline: 'Botanical Living · Pan-India Studio',
    legalName: 'Seeds Care Botanicals Pvt. Ltd.',
    guaranteeText: '14-Day Live Plant Guarantee',
  },
  headerNav: [
    { id: 'nav-all', label: 'Shop All', category: '' },
    {
      id: 'nav-plants',
      label: 'Plants',
      category: 'Plants',
      subItems: [
        { id: 'sub-indoor', label: 'Indoor Plants', category: 'Indoor Plants' },
        { id: 'sub-outdoor', label: 'Outdoor Plants', category: 'Outdoor Plants' },
        { id: 'sub-succulents', label: 'Succulents', category: 'Succulents' },
        { id: 'sub-hanging', label: 'Hanging Plants', category: 'Hanging Planters' },
      ],
    },
    {
      id: 'nav-planters',
      label: 'Planters',
      category: 'Planters',
      subItems: [
        { id: 'sub-fiber', label: 'Fiber Pots', category: 'Fiber Pots' },
        { id: 'sub-ceramic', label: 'Ceramic Pots', category: 'Ceramic Pots' },
        { id: 'sub-terracotta', label: 'Terracotta Pots', category: 'Terracotta Pots' },
        { id: 'sub-cement', label: 'Cement Pots', category: 'Cement Pots' },
      ],
    },
    { id: 'nav-artificial', label: 'Artificial Plants', category: 'Artificial Plants' },
  ],
  announcement: {
    enabled: true,
    text: 'Complimentary pan-India shipping above ₹1,999 · Use code MONSOON15 for 15% off',
  },
  contact: {
    phone: '+91 20 4852 1940',
    email: 'concierge@seedscare.in',
    location: 'Lane 7, Koregaon Park, Pune 411001 · Bengaluru Studio',
    hours: 'Mon – Sat · 10:00 AM – 7:00 PM IST',
  },
  social: {
    instagramHandle: '@seedscare',
    instagramUrl: 'https://instagram.com/seedscare',
    facebookUrl: 'https://facebook.com/seedscare',
    youtubeUrl: 'https://youtube.com/@seedscare',
    pinterestUrl: 'https://pinterest.com/seedscare',
  },
  whatsapp: {
    enabled: true,
    phone: '912048521940',
    label: 'Chat on WhatsApp',
    message: 'Hi Seeds Care! I would love help choosing plants and ceramic pots for my space.',
  },
  hero: {
    eyebrow: 'Botanical Living · Pan-India Studio',
    headline: 'Bring Nature Home.',
    subheading:
      'Discover beautiful plants and thoughtfully designed pots that make every space feel alive.',
    primaryCta: 'Shop Plants',
    secondaryCta: 'Explore Pots',
    image: IMG.heroLiving,
    stats: [
      { value: '14-Day', label: 'Live Plant Guarantee' },
      { value: '1,220°C', label: 'Kiln-Fired Stoneware' },
      { value: '48–72h', label: 'Cushioned Transit' },
    ],
  },
  sections: {
    categoriesEyebrow: 'Curated Collections',
    categoriesTitle: 'Shop by Category',
    bestSellersEyebrow: 'Customer Favorites',
    bestSellersTitle: 'Best Sellers',
    newArrivalsEyebrow: 'Fresh from the Greenhouse',
    newArrivalsTitle: 'New Arrivals',
    stylingEyebrow: 'Interior Edit',
    stylingTitle: 'Plant Styling Inspiration',
    reviewsEyebrow: 'Verified Homes & Studios',
    reviewsTitle: 'Loved by Plant Collectors',
    reviewsRatingSummary: '4.9 / 5.0 average across 1,400+ orders',
  },
  promo: {
    eyebrow: 'Seasonal Collection',
    headline: 'Make Room for More Green.',
    description:
      'Refresh your home with our curated collection of beautiful plants and timeless planters.',
    ctaLabel: 'Shop the Collection',
    image: IMG.promoSanctuary,
  },
  whyChooseUs: [
    {
      icon: 'sprout',
      title: 'Healthy, Handpicked Plants',
      desc: 'Acclimatized for 6+ weeks in our Pune and Bengaluru greenhouses before dispatch.',
    },
    {
      icon: 'shield',
      title: 'Premium Quality Pots',
      desc: 'Breathable stoneware, cast concrete, and Jaipur terracotta with fitted saucers.',
    },
    {
      icon: 'package',
      title: 'Secure Packaging & Delivery',
      desc: 'Custom-molded suspension sleeves protect foliage and ceramic rims in transit.',
    },
    {
      icon: 'book',
      title: 'Easy Plant Care Guidance',
      desc: 'Every order includes tailored watering rhythms and lifetime horticulturist advice.',
    },
  ],
  stylingInspiration: STYLING_INSPIRATIONS.map((item) => ({ ...item })),
  newsletter: {
    eyebrow: 'Community Journal',
    headline: 'Grow Something Beautiful.',
    description:
      'Join our green community for plant care tips, new arrivals, and exclusive offers.',
    buttonLabel: 'Join Community',
    lookbookHandle: '@seedscare Lookbook',
    lookbookImages: [
      IMG.monstera,
      IMG.ceramicPots,
      IMG.hangingMacrame,
      IMG.succulents,
      IMG.fiddleLeaf,
      IMG.careTools,
    ],
  },
  about: {
    eyebrow: 'Our Story',
    headline: 'Rooted in Craft & Calm Architecture',
    paragraphs: [
      'Founded between Pune’s greenhouses and Jaipur’s pottery kilns, Seeds Care pairs slow-grown, acclimatized plants with stoneware, terracotta, and architectural concrete pots designed for Indian homes.',
      'Every plant is nurtured in peat-free organic coco-bark substrate and shipped in plastic-free ventilated bracing so it settles into your light effortlessly.',
    ],
    ctaLabel: 'Browse the Store',
    image: IMG.promoSanctuary,
  },
  careGuide: {
    eyebrow: 'Botanical Care Library',
    headline: 'Simple Rhythms for Thriving Spaces',
    description:
      'Whether you are welcoming your first Snake Plant or caring for a mature Fiddle Leaf Fig, healthy greenery comes down to matching light, drainage, and patient observation.',
    primaryCta: 'Shop Care Tools & Soil',
    secondaryCta: 'Explore Gift Sets',
    image: IMG.careTools,
    guides: [
      {
        id: 'guide-light',
        icon: 'sun',
        title: 'Reading Indoor Light',
        summary:
          'Bright indirect light means an unobstructed view of the sky within 3–6 feet of an east or north window, without harsh midday sun scorching foliage.',
        tips: [
          'Low light corners suit Snake Plants, ZZ Plants, and Peace Lilies.',
          'Rotate indoor trees like Monstera and Fiddle Leaf Fig 90° every Sunday.',
          'Move desert succulents like Jade and Aloe directly onto bright sills.',
        ],
      },
      {
        id: 'guide-water',
        icon: 'droplets',
        title: 'The Finger-Check Watering Rule',
        summary:
          'Overwatering is the primary cause of indoor plant stress. Never water strictly by calendar dates—check soil moisture two inches beneath the surface first.',
        tips: [
          'Always pour until excess runs cleanly out of the pot drainage hole.',
          'Empty ceramic saucers 15 minutes after watering so roots stay oxygenated.',
          'Use room-temperature filtered water for Calatheas and Peace Lilies.',
        ],
      },
      {
        id: 'guide-humidity',
        icon: 'wind',
        title: 'Humidity & Leaf Hygiene',
        summary:
          'Tropical aroids breathe through microscopic stomata on their leaves. Dust coats these pores and slows natural growth.',
        tips: [
          'Wipe broad leaves gently every 3–4 weeks using a soft damp cotton cloth.',
          'Mist ferns and monsteras in the morning with a fine brass mister.',
          'Keep tropical plants clear of direct air-conditioner vents.',
        ],
      },
      {
        id: 'guide-repotting',
        icon: 'leaf',
        title: 'Substrate & Repotting',
        summary:
          'Most houseplants only need a larger vessel every 18–24 months when roots begin circling the bottom drainage holes.',
        tips: [
          'Step up just 2 inches in pot diameter at a time to prevent soggy soil.',
          'Use chunky coco-bark and perlite blends for Monstera and Pothos.',
          'Soak unglazed terracotta pots briefly before repotting.',
        ],
      },
    ],
  },
  policies: {
    shipping: {
      eyebrow: 'Delivery & Guarantee',
      title: 'Shipping & Returns Policy',
      lastUpdated: 'Updated May 2025',
      sections: [
        {
          heading: 'Pan-India Dispatch',
          body: 'Orders placed before 2:00 PM IST ship within 24–48 hours from our Pune or Bengaluru botanical hubs. Orders above ₹1,999 qualify for complimentary standard shipping.',
        },
        {
          heading: 'Cushioned Live-Plant Packaging',
          body: 'Each potted specimen is secured with biodegradable collar bracing and moisture-retaining moss so soil stays intact through transit.',
        },
        {
          heading: '14-Day Replacement Guarantee',
          body: 'If a plant arrives with transit stress or a ceramic vessel arrives chipped, share photos within 48 hours at concierge@seedscare.in for an immediate free replacement or full refund.',
        },
      ],
    },
    privacy: {
      eyebrow: 'Data Stewardship',
      title: 'Privacy Policy',
      lastUpdated: 'Updated May 2025',
      sections: [
        {
          heading: 'Information We Collect',
          body: 'We store only your verified Google account email, display name, saved delivery addresses, wishlist, and order history securely in Google Firebase Firestore.',
        },
        {
          heading: 'Zero Third-Party Ad Selling',
          body: 'Your personal contact and address records are used solely to fulfill plant deliveries and provide requested care support.',
        },
        {
          heading: 'Account & Data Control',
          body: 'You may update or remove saved shipping addresses anytime from your Account Dashboard or request complete profile deletion.',
        },
      ],
    },
    terms: {
      eyebrow: 'Store Terms',
      title: 'Terms & Conditions',
      lastUpdated: 'Updated May 2025',
      sections: [
        {
          heading: 'Natural Botanical Variation',
          body: 'Every living plant is unique in leaf count and organic silhouette. Height ranges listed on product pages reflect mature nursery stock.',
        },
        {
          heading: 'Pricing & Taxes',
          body: 'All listed prices are in Indian Rupees (₹). Applicable GST is itemized clearly at checkout prior to payment confirmation.',
        },
        {
          heading: 'Order Cancellations',
          body: 'Confirmed orders can be cancelled directly from your Account Dashboard prior to packing and dispatch.',
        },
      ],
    },
  },
  footer: {
    bio: 'Cultivating heirloom indoor foliage, outdoor palms, and wheel-thrown ceramic planters across India. Every specimen is greenhouse-acclimatized and packed for safe transit.',
    shopHeading: 'Shop',
    studioHeading: 'Studio & Care',
    dispatchHeading: 'Botanical Dispatch',
    dispatchDescription:
      'Receive seasonal repotting reminders, greenhouse drops, and member offers.',
    dispatchPlaceholder: 'you@domain.com',
    dispatchButton: 'Subscribe',
    copyrightText: '© 2026 Seeds Care Botanicals Pvt. Ltd. All rights reserved.',
    guaranteeText: '14-Day Live Plant Guarantee',
  },
};

export function mergeSiteContent(partial?: Partial<SiteContent> | null): SiteContent {
  if (!partial) return DEFAULT_SITE_CONTENT;
  return {
    brand: { ...DEFAULT_SITE_CONTENT.brand, ...(partial.brand || {}) },
    headerNav:
      Array.isArray(partial.headerNav) && partial.headerNav.length > 0
        ? partial.headerNav.map((item) => {
            if (Array.isArray(item.subItems)) return item;
            const fallback = DEFAULT_SITE_CONTENT.headerNav.find(
              (d) => d.id === item.id || d.category.toLowerCase() === (item.category || '').toLowerCase()
            );
            return fallback?.subItems ? { ...item, subItems: fallback.subItems } : item;
          })
        : DEFAULT_SITE_CONTENT.headerNav,
    announcement: { ...DEFAULT_SITE_CONTENT.announcement, ...(partial.announcement || {}) },
    contact: { ...DEFAULT_SITE_CONTENT.contact, ...(partial.contact || {}) },
    social: { ...DEFAULT_SITE_CONTENT.social, ...(partial.social || {}) },
    whatsapp: { ...DEFAULT_SITE_CONTENT.whatsapp, ...(partial.whatsapp || {}) },
    hero: {
      ...DEFAULT_SITE_CONTENT.hero,
      ...(partial.hero || {}),
      stats:
        Array.isArray(partial.hero?.stats) && partial.hero.stats.length > 0
          ? partial.hero.stats
          : DEFAULT_SITE_CONTENT.hero.stats,
    },
    sections: { ...DEFAULT_SITE_CONTENT.sections, ...(partial.sections || {}) },
    promo: { ...DEFAULT_SITE_CONTENT.promo, ...(partial.promo || {}) },
    whyChooseUs:
      Array.isArray(partial.whyChooseUs) && partial.whyChooseUs.length > 0
        ? partial.whyChooseUs
        : DEFAULT_SITE_CONTENT.whyChooseUs,
    stylingInspiration:
      Array.isArray(partial.stylingInspiration) && partial.stylingInspiration.length > 0
        ? partial.stylingInspiration
        : DEFAULT_SITE_CONTENT.stylingInspiration,
    newsletter: {
      ...DEFAULT_SITE_CONTENT.newsletter,
      ...(partial.newsletter || {}),
      lookbookImages:
        Array.isArray(partial.newsletter?.lookbookImages) &&
        partial.newsletter.lookbookImages.length > 0
          ? partial.newsletter.lookbookImages
          : DEFAULT_SITE_CONTENT.newsletter.lookbookImages,
    },
    about: {
      ...DEFAULT_SITE_CONTENT.about,
      ...(partial.about || {}),
      paragraphs:
        Array.isArray(partial.about?.paragraphs) && partial.about.paragraphs.length > 0
          ? partial.about.paragraphs
          : DEFAULT_SITE_CONTENT.about.paragraphs,
    },
    careGuide: {
      ...DEFAULT_SITE_CONTENT.careGuide,
      ...(partial.careGuide || {}),
      guides:
        Array.isArray(partial.careGuide?.guides) && partial.careGuide.guides.length > 0
          ? partial.careGuide.guides
          : DEFAULT_SITE_CONTENT.careGuide.guides,
    },
    policies: {
      privacy: {
        ...DEFAULT_SITE_CONTENT.policies.privacy,
        ...(partial.policies?.privacy || {}),
        sections:
          Array.isArray(partial.policies?.privacy?.sections)
            ? partial.policies.privacy.sections
            : DEFAULT_SITE_CONTENT.policies.privacy.sections,
      },
      terms: {
        ...DEFAULT_SITE_CONTENT.policies.terms,
        ...(partial.policies?.terms || {}),
        sections:
          Array.isArray(partial.policies?.terms?.sections)
            ? partial.policies.terms.sections
            : DEFAULT_SITE_CONTENT.policies.terms.sections,
      },
      shipping: {
        ...DEFAULT_SITE_CONTENT.policies.shipping,
        ...(partial.policies?.shipping || {}),
        sections:
          Array.isArray(partial.policies?.shipping?.sections)
            ? partial.policies.shipping.sections
            : DEFAULT_SITE_CONTENT.policies.shipping.sections,
      },
    },
    footer: { ...DEFAULT_SITE_CONTENT.footer, ...(partial.footer || {}) },
    updatedAt: partial.updatedAt,
  };
}
