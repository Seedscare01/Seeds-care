import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Droplets,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  Truck,
} from 'lucide-react';
import { BotanicalImage } from '../components/BotanicalImage';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { allowThrottledAction } from '../lib/security';
import { fetchUserOrders, submitProductReview } from '../services/storeService';

export const ProductDetailPage: React.FC<{ slug: string }> = ({ slug }) => {
  const {
    products,
    reviews,
    inventoryMap,
    navigate,
    addToCart,
    wishlistIds,
    toggleWishlist,
    user,
    setIsAuthModalOpen,
    pushToast,
  } = useStore();

  const product = useMemo(
    () => products.find((p) => p.slug === slug) || products[0],
    [products, slug]
  );

  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'details' | 'care' | 'specs'>('details');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Review submission state
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setActiveImage(0);
    setQuantity(1);
  }, [slug]);

  if (!product) return null;

  const liveStock = inventoryMap[product.id]?.stockCount ?? product.stockCount;
  const available = product.inStock && liveStock > 0;
  const isSaved = wishlistIds.includes(product.id);
  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const productReviews = reviews.filter((r) => r.productId === product.id);
  const relatedProducts = products
    .filter((p) => p.id !== product.id && (p.category === product.category || p.featured))
    .slice(0, 3);

  const bundleCompanion = products.find(
    (p) => p.id !== product.id && p.category === 'Plant Accessories'
  );

  const faqs = [
    {
      q: 'How is the plant packaged to stay safe during shipping?',
      a: 'Each plant is hydrated, wrapped in breathable moss and biodegradable paper sleeves, and locked into a custom corrugated suspension brace so the soil stays in place and foliage remains untouched.',
    },
    {
      q: 'Does the planter come with a drainage hole and saucer?',
      a: 'All ceramic, terracotta, and concrete vessels include pre-drilled drainage apertures. Stoneware pots include fitted drainage saucers or removable silicone plugs for wooden surfaces.',
    },
    {
      q: 'What happens if my plant arrives damaged?',
      a: 'Every live botanical shipment carries our 14-day replacement guarantee. Simply share a photo within 48 hours of delivery and we ship a fresh specimen at no cost.',
    },
  ];

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }
    if (revTitle.trim().length < 2 || revComment.trim().length < 5) {
      pushToast('Complete your review', 'Please add a short headline and comment.', 'error');
      return;
    }
    if (!allowThrottledAction('review_submit', 4000)) {
      pushToast('Please wait', 'Your review is already being submitted.', 'info');
      return;
    }
    setSubmittingReview(true);
    try {
      let hasPurchased = false;
      try {
        const userOrders = await fetchUserOrders(user.uid);
        hasPurchased = userOrders.some(
          (o) =>
            o.status !== 'cancelled' &&
            o.items.some((item) => item.productId === product.id)
        );
      } catch {
        hasPurchased = false;
      }
      await submitProductReview({
        productId: product.id,
        userId: user.uid,
        authorName: user.displayName || user.email?.split('@')[0] || 'Customer',
        authorLocation: 'India',
        rating: revRating,
        title: revTitle.trim(),
        comment: revComment.trim(),
        verifiedPurchase: hasPurchased,
      });
      setRevTitle('');
      setRevComment('');
      setRevRating(5);
      pushToast('Review published', 'Thank you for sharing your experience.');
    } catch {
      pushToast(
        'Could not save review',
        'Make sure the product is synced to Firestore or try signing in again.',
        'error'
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-[#5C645C] mb-6">
        <button
          type="button"
          onClick={() => navigate({ page: 'shop' })}
          className="inline-flex items-center gap-1.5 hover:text-[#244B37] font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Shop</span>
        </button>
        <span aria-hidden="true">/</span>
        <button
          type="button"
          onClick={() => navigate({ page: 'shop', category: product.category })}
          className="hover:text-[#244B37]"
        >
          {product.category}
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-[#282C28] truncate">{product.name}</span>
      </div>

      {/* Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left: Sticky Gallery */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
          <div className="rounded-2xl overflow-hidden bg-[#EFECE4] border border-[#282C28]/8">
            <BotanicalImage
              src={product.images[activeImage] || product.images[0]}
              alt={product.name}
              aspectClass="aspect-[4/3] w-full object-cover"
              priority
            />
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`rounded-xl overflow-hidden border transition-all bg-[#EFECE4] ${
                    activeImage === idx
                      ? 'border-[#244B37] ring-2 ring-[#244B37]/20'
                      : 'border-[#282C28]/10 opacity-75 hover:opacity-100'
                  }`}
                >
                  <BotanicalImage
                    src={imgUrl}
                    alt={`${product.name} view ${idx + 1}`}
                    aspectClass="aspect-[4/3] w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Sticky Purchase Details */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#282C28]/8 p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex items-center justify-between text-xs text-[#5C645C] mb-2">
              <span>
                {product.category} · {product.plantType}
              </span>
              {product.badge && (
                <span className="font-semibold uppercase tracking-wider text-[#244B37]">
                  {product.badge}
                </span>
              )}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#282C28] leading-tight">
              {product.name}
            </h1>

            <div className="flex items-center gap-3 mt-3 text-xs text-[#5C645C]">
              <div className="flex items-center gap-1 text-[#C47B59]">
                <Star className="w-4 h-4 fill-current" />
                <span className="font-semibold text-[#282C28] tabular-nums">
                  {product.rating.toFixed(1)}
                </span>
              </div>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {product.reviewCount + productReviews.length} customer reviews
              </span>
              <span aria-hidden="true">·</span>
              <span className={available ? 'text-[#244B37] font-medium' : 'text-[#C47B59] font-medium'}>
                {available ? 'In Stock' : 'Out of Stock'}
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-3 pt-2 border-t border-[#282C28]/8">
            <span className="text-2xl font-semibold text-[#282C28] tabular-nums">
              ₹{product.price.toLocaleString('en-IN')}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <>
                <span className="text-base text-[#5C645C] line-through tabular-nums">
                  ₹{product.originalPrice.toLocaleString('en-IN')}
                </span>
                <span className="text-xs font-semibold text-[#244B37] tabular-nums">
                  Save {discountPct}%
                </span>
              </>
            )}
          </div>

          <p className="text-sm text-[#5C645C] leading-relaxed">{product.shortDescription}</p>

          {/* Key Botanical Specs Grid */}
          <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-[#F7F5EF] border border-[#282C28]/8 text-xs">
            <div className="flex items-start gap-2.5">
              <Sun className="w-4 h-4 text-[#244B37] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#282C28]">Light</p>
                <p className="text-[#5C645C]">{product.lightRequirement}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Droplets className="w-4 h-4 text-[#244B37] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#282C28]">Maintenance</p>
                <p className="text-[#5C645C]">{product.maintenanceLevel}</p>
              </div>
            </div>
            <div>
              <p className="font-semibold text-[#282C28]">Specimen Size</p>
              <p className="text-[#5C645C] mt-0.5">{product.dimensions}</p>
            </div>
            <div>
              <p className="font-semibold text-[#282C28]">Vessel ({product.potMaterial})</p>
              <p className="text-[#5C645C] mt-0.5">{product.potDimensions}</p>
            </div>
          </div>

          {/* Quantity & CTAs */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#282C28]/15 rounded-lg bg-[#F7F5EF]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-11 flex items-center justify-center hover:bg-[#EFECE4] rounded-l-lg"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, liveStock), q + 1))}
                  aria-label="Increase quantity"
                  className="w-10 h-11 flex items-center justify-center hover:bg-[#EFECE4] rounded-r-lg"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!available}
                onClick={() => addToCart(product, quantity, true)}
                className="flex-1 inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-[#244B37] text-[#F7F5EF] text-sm font-semibold hover:bg-[#1B3A2A] transition-colors disabled:opacity-50"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{available ? 'Add to Bag' : 'Sold Out'}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Toggle wishlist"
                className="w-11 h-11 rounded-lg border border-[#282C28]/15 flex items-center justify-center hover:border-[#C47B59]"
              >
                <Heart
                  className={`w-4 h-4 ${isSaved ? 'fill-[#C47B59] text-[#C47B59]' : 'text-[#282C28]'}`}
                />
              </button>
            </div>

            <button
              type="button"
              disabled={!available}
              onClick={() => {
                addToCart(product, quantity, false);
                navigate({ page: 'checkout' });
              }}
              className="w-full h-11 rounded-lg border border-[#244B37] text-[#244B37] text-sm font-semibold hover:bg-[#EFECE4] transition-colors disabled:opacity-50"
            >
              Buy Now
            </button>
          </div>

          <div className="pt-4 border-t border-[#282C28]/8 space-y-2 text-xs text-[#5C645C]">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#244B37] shrink-0" />
              <span>Estimated delivery in 2–4 business days · Free shipping above ₹1,999</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#244B37] shrink-0" />
              <span>14-day live arrival &amp; transit replacement guarantee</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabbed Details / Care Guide / Specifications */}
      <section className="mt-16 bg-white rounded-2xl border border-[#282C28]/8 p-6 sm:p-10">
        <div className="flex flex-wrap gap-2 border-b border-[#282C28]/10 pb-4 mb-6">
          {[
            { id: 'details', label: 'Product Details' },
            { id: 'care', label: 'Plant Care Guide' },
            { id: 'specs', label: 'Specifications' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#244B37] text-[#F7F5EF]'
                  : 'bg-[#F7F5EF] text-[#5C645C] hover:text-[#282C28]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'details' && (
          <div className="prose max-w-3xl text-sm text-[#282C28] leading-relaxed space-y-4">
            <p>{product.description}</p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 text-xs text-[#5C645C]">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#244B37]" />
                <span>Grown organically without chemical leaf shine</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#244B37]" />
                <span>{product.petFriendly ? 'Pet-friendly botanical variety' : 'Keep elevated from curious pets'}</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#244B37]" />
                <span>Custom aerated substrate mixed fresh prior to dispatch</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#244B37]" />
                <span>Includes printed care card in every box</span>
              </li>
            </ul>
          </div>
        )}

        {activeTab === 'care' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div className="p-5 rounded-xl bg-[#F7F5EF] space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#244B37]">Watering Rhythm</p>
              <p className="text-[#282C28] leading-relaxed">{product.wateringGuide}</p>
            </div>
            <div className="p-5 rounded-xl bg-[#F7F5EF] space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#244B37]">Light Placement</p>
              <p className="text-[#282C28] leading-relaxed">
                Thrives best in <strong>{product.lightRequirement}</strong> conditions. Avoid sudden moves between extreme light levels.
              </p>
            </div>
            <div className="p-5 rounded-xl bg-[#F7F5EF] space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#244B37]">Seasonal Tips</p>
              <p className="text-[#282C28] leading-relaxed">{product.careTips}</p>
            </div>
          </div>
        )}

        {activeTab === 'specs' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm max-w-3xl">
            {[
              ['Category', product.category],
              ['Botanical Type', product.plantType],
              ['Overall Dimensions', product.dimensions],
              ['Vessel Dimensions', product.potDimensions],
              ['Pot Material', product.potMaterial],
              ['Care Difficulty', product.maintenanceLevel],
              ['Light Needs', product.lightRequirement],
              ['Pet Safe', product.petFriendly ? 'Yes' : 'Keep out of reach'],
            ].map(([label, val]) => (
              <div key={label} className="flex justify-between py-2.5 border-b border-[#282C28]/8">
                <span className="text-[#5C645C]">{label}</span>
                <span className="font-medium text-[#282C28] text-right">{val}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Frequently Bought Together */}
      {bundleCompanion && (
        <section className="mt-12 bg-[#EFECE4]/70 rounded-2xl border border-[#282C28]/8 p-6 sm:p-8 flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-xl overflow-hidden bg-white">
                <BotanicalImage src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
              </div>
              <span className="text-lg font-semibold text-[#5C645C]">+</span>
              <div className="w-16 h-16 rounded-xl overflow-hidden bg-white">
                <BotanicalImage src={bundleCompanion.images[0]} alt={bundleCompanion.name} className="w-full h-full object-cover" />
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#244B37]">
                Frequently Bought Together
              </p>
              <p className="text-sm font-semibold text-[#282C28] mt-0.5">
                {product.name} + {bundleCompanion.name}
              </p>
              <p className="text-xs text-[#5C645C] tabular-nums mt-0.5">
                Combined price: ₹{(product.price + bundleCompanion.price).toLocaleString('en-IN')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              addToCart(product, 1, false);
              addToCart(bundleCompanion, 1, true);
            }}
            className="px-5 py-3 rounded-lg bg-[#244B37] text-[#F7F5EF] text-xs font-semibold hover:bg-[#1B3A2A] transition-colors whitespace-nowrap shrink-0"
          >
            Add Both to Bag
          </button>
        </section>
      )}

      {/* Customer Reviews + Write Review */}
      <section className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-[#5C645C] mb-1">
              Community Notes
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#282C28]">Customer Reviews</h2>
          </div>

          {productReviews.length === 0 ? (
            <div className="p-6 bg-white rounded-xl border border-[#282C28]/8 text-sm text-[#5C645C]">
              No individual reviews written for this piece yet. Be the first to share how it settled into your space.
            </div>
          ) : (
            <div className="space-y-4">
              {productReviews.map((rev) => (
                <div key={rev.id} className="p-5 bg-white rounded-xl border border-[#282C28]/8 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-[#C47B59]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                    <span className="text-xs text-[#5C645C]">
                      {rev.verifiedPurchase ? 'Verified Buyer' : 'Community Member'}
                    </span>
                  </div>
                  <h3 className="font-sans text-sm font-semibold text-[#282C28]">{rev.title}</h3>
                  <p className="text-sm text-[#5C645C] leading-relaxed">{rev.comment}</p>
                  <p className="text-xs font-medium text-[#282C28] pt-1">
                    {rev.authorName} {rev.authorLocation ? `· ${rev.authorLocation}` : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={handleReviewSubmit}
          className="lg:col-span-5 bg-white rounded-2xl border border-[#282C28]/8 p-6 space-y-4"
        >
          <h3 className="font-display text-2xl font-semibold text-[#282C28]">Write a Review</h3>
          <div>
            <p className="text-xs font-medium text-[#5C645C] mb-1.5">Your Rating</p>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRevRating(star)}
                  aria-label={`Rate ${star} stars`}
                  className="p-1"
                >
                  <Star
                    className={`w-5 h-5 ${
                      star <= revRating ? 'fill-[#C47B59] text-[#C47B59]' : 'text-[#282C28]/20'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="rev-title" className="block text-xs font-medium text-[#282C28] mb-1">
              Headline
            </label>
            <input
              id="rev-title"
              type="text"
              value={revTitle}
              onChange={(e) => setRevTitle(e.target.value)}
              placeholder="e.g., Lush foliage and sturdy pot"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] border border-[#282C28]/15 text-sm focus:outline-none focus:border-[#244B37]"
            />
          </div>

          <div>
            <label htmlFor="rev-comment" className="block text-xs font-medium text-[#282C28] mb-1">
              Review
            </label>
            <textarea
              id="rev-comment"
              rows={3}
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              placeholder="Share how the plant arrived and how it fits your home..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] border border-[#282C28]/15 text-sm focus:outline-none focus:border-[#244B37]"
            />
          </div>

          <button
            type="submit"
            disabled={submittingReview}
            className="w-full py-2.5 rounded-lg bg-[#244B37] text-[#F7F5EF] text-sm font-semibold hover:bg-[#1B3A2A] transition-colors"
          >
            {user
              ? submittingReview
                ? 'Publishing...'
                : 'Submit Review'
              : 'Sign in with Google to Review'}
          </button>
        </form>
      </section>

      {/* Frequently Asked Questions */}
      <section className="mt-16 max-w-3xl">
        <h2 className="font-display text-3xl font-semibold text-[#282C28] mb-6">
          Frequently Asked Questions
        </h2>
        <div className="space-y-3">
          {faqs.map((faq, idx) => (
            <div key={idx} className="bg-white rounded-xl border border-[#282C28]/8 overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full px-5 py-4 flex items-center justify-between text-left text-sm font-semibold text-[#282C28]"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#5C645C] transition-transform ${
                    openFaq === idx ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openFaq === idx && (
                <div className="px-5 pb-4 text-sm text-[#5C645C] leading-relaxed border-t border-[#282C28]/6 pt-3">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Related Products */}
      <section className="mt-16">
        <div className="flex items-center gap-2 mb-6">
          <Sparkles className="w-4 h-4 text-[#244B37]" />
          <h2 className="font-display text-3xl font-semibold text-[#282C28]">
            You Might Also Like
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {relatedProducts.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>
    </main>
  );
};
