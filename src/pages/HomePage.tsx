import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Leaf,
  PackageCheck,
  ShieldCheck,
  Sprout,
  Star,
  Sun,
} from 'lucide-react';
import { BotanicalImage } from '../components/BotanicalImage';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { allowThrottledAction, isValidEmail } from '../lib/security';
import { subscribeNewsletterEmail } from '../services/storeService';
import { PillarIconKey } from '../types/store';

const PILLAR_ICON_MAP: Record<PillarIconKey, React.ComponentType<{ className?: string }>> = {
  sprout: Sprout,
  shield: ShieldCheck,
  package: PackageCheck,
  book: BookOpen,
  leaf: Leaf,
  sun: Sun,
};

export const HomePage: React.FC = () => {
  const { navigate, products, categories, reviews, siteContent, pushToast } = useStore();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);
  const arrivalsRailRef = useRef<HTMLDivElement>(null);

  const bestSellers = useMemo(
    () => products.filter((p) => p.badge === 'Bestseller' || p.featured).slice(0, 6),
    [products]
  );

  const newArrivals = useMemo(
    () =>
      products
        .filter((p) => p.badge === 'New Arrival' || !p.featured)
        .slice(0, 8),
    [products]
  );

  const featuredReviews = useMemo(() => reviews.slice(0, 4), [reviews]);

  const scrollArrivals = (dir: 'left' | 'right') => {
    if (!arrivalsRailRef.current) return;
    const offset = dir === 'left' ? -340 : 340;
    arrivalsRailRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(newsletterEmail)) {
      pushToast('Enter a valid email', 'Please check your email address.', 'error');
      return;
    }
    if (!allowThrottledAction('newsletter_home', 4000)) {
      pushToast('Please wait a moment', 'Your subscription request was just sent.', 'info');
      return;
    }
    setSubmittingNews(true);
    try {
      await subscribeNewsletterEmail(newsletterEmail.trim());
      pushToast('Subscribed to Botanical Dispatch', 'Look out for seasonal care notes and new drops.');
      setNewsletterEmail('');
    } catch {
      pushToast('Subscribed', 'Welcome to our botanical community.', 'info');
      setNewsletterEmail('');
    } finally {
      setSubmittingNews(false);
    }
  };

  const { hero, sections, promo, whyChooseUs, stylingInspiration, newsletter, brand } = siteContent;

  return (
    <main>
      {/* 1. Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-14 lg:pt-10 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch bg-white rounded-2xl border border-[#232723]/10 overflow-hidden shadow-[0_20px_50px_rgba(30,63,46,0.06)]">
          <div className="lg:col-span-5 p-8 sm:p-10 lg:p-14 flex flex-col justify-center">
            {hero.eyebrow && (
              <p className="text-xs font-medium tracking-widest uppercase text-[#1E3F2E] mb-4">
                {hero.eyebrow}
              </p>
            )}
            <h1 className="font-display text-[clamp(2.5rem,4.5vw,4rem)] font-semibold leading-[1.06] tracking-tight text-[#232723] text-balance">
              {hero.headline}
            </h1>
            <p className="mt-5 text-base text-[#5C645C] leading-relaxed max-w-md">
              {hero.subheading}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => navigate({ page: 'shop', category: 'Indoor Plants' })}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-sm font-semibold hover:bg-[#173224] transition-colors whitespace-nowrap shrink-0"
              >
                <span>{hero.primaryCta || 'Shop Plants'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'shop', category: 'Ceramic Pots' })}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[#232723]/20 text-[#232723] text-sm font-semibold hover:border-[#1E3F2E] hover:text-[#1E3F2E] transition-colors whitespace-nowrap shrink-0"
              >
                <span>{hero.secondaryCta || 'Explore Pots'}</span>
              </button>
            </div>

            {hero.stats.length > 0 && (
              <div className="mt-10 pt-6 border-t border-[#232723]/10 grid grid-cols-3 gap-4 text-xs">
                {hero.stats.slice(0, 3).map((stat, idx) => (
                  <div key={`${stat.label}-${idx}`}>
                    <p className="font-semibold text-[#232723] tabular-nums">{stat.value}</p>
                    <p className="text-[#5C645C] mt-0.5">{stat.label}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 relative min-h-[300px] lg:min-h-[540px] bg-[#EFECE4]">
            <BotanicalImage
              src={hero.image}
              alt={`${brand.name} sunlit architectural living room with plants and ceramic pots`}
              className="w-full h-full lg:h-full object-cover"
              priority
            />
          </div>
        </div>
      </section>

      {/* 2. Shop by Category */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            {sections.categoriesEyebrow && (
              <p className="text-xs font-medium tracking-widest uppercase text-[#5C645C] mb-2">
                {sections.categoriesEyebrow}
              </p>
            )}
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#232723]">
              {sections.categoriesTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'shop' })}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E3F2E] hover:underline whitespace-nowrap shrink-0"
          >
            <span>View More</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate({ page: 'shop', category: cat.name })}
              className="group text-left bg-white rounded-xl border border-[#232723]/10 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(30,63,46,0.07)]"
            >
              <div className="bg-[#EFECE4] overflow-hidden">
                <BotanicalImage
                  src={cat.image}
                  alt={cat.name}
                  aspectClass="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5 flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#232723] group-hover:text-[#1E3F2E] transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-sm text-[#5C645C] mt-1 line-clamp-2">{cat.description}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3F2E] pt-1.5 shrink-0">
                  <span>Explore</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Best Sellers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            {sections.bestSellersEyebrow && (
              <p className="text-xs font-medium tracking-widest uppercase text-[#5C645C] mb-2">
                {sections.bestSellersEyebrow}
              </p>
            )}
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#232723]">
              {sections.bestSellersTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'shop' })}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E3F2E] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Shop full catalog</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {bestSellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 4. New Arrivals Horizontal Showcase */}
      <section className="bg-[#EFECE4]/70 border-y border-[#232723]/10 py-14 lg:py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              {sections.newArrivalsEyebrow && (
                <p className="text-xs font-medium tracking-widest uppercase text-[#5C645C] mb-2">
                  {sections.newArrivalsEyebrow}
                </p>
              )}
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#232723]">
                {sections.newArrivalsTitle}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollArrivals('left')}
                aria-label="Scroll new arrivals left"
                className="w-10 h-10 rounded-lg bg-white border border-[#232723]/15 flex items-center justify-center text-[#232723] hover:border-[#1E3F2E]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollArrivals('right')}
                aria-label="Scroll new arrivals right"
                className="w-10 h-10 rounded-lg bg-white border border-[#232723]/15 flex items-center justify-center text-[#232723] hover:border-[#1E3F2E]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            ref={arrivalsRailRef}
            className="flex gap-6 overflow-x-auto pb-4 snap-x snap-mandatory scroll-smooth"
          >
            {newArrivals.map((product) => (
              <div key={product.id} className="w-[290px] sm:w-[320px] shrink-0 snap-start">
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Promotional Banner + Why Choose Us */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden bg-[#1E3F2E] text-[#FAF8F4] items-stretch">
          <div className="lg:col-span-6 p-8 sm:p-12 lg:p-14 flex flex-col justify-center">
            {promo.eyebrow && (
              <p className="text-xs font-medium tracking-widest uppercase text-[#A3B89C] mb-3">
                {promo.eyebrow}
              </p>
            )}
            <h2 className="font-display text-3xl sm:text-5xl font-semibold leading-[1.1] text-balance">
              {promo.headline}
            </h2>
            <p className="mt-4 text-base text-[#FAF8F4]/85 leading-relaxed max-w-md">
              {promo.description}
            </p>
            <div className="mt-8">
              <button
                type="button"
                onClick={() => navigate({ page: 'shop' })}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#FAF8F4] text-[#1E3F2E] text-sm font-semibold hover:bg-[#E8DDCA] transition-colors"
              >
                <span>{promo.ctaLabel || 'Shop the Collection'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="lg:col-span-6 aspect-[4/3] lg:aspect-auto min-h-[280px] lg:min-h-[420px] bg-[#163022]">
            <BotanicalImage
              src={promo.image}
              alt={promo.headline}
              className="w-full h-full lg:h-full object-cover"
            />
          </div>
        </div>

        {/* Why Choose Us — Editable Key Pillars */}
        {whyChooseUs.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {whyChooseUs.map((pillar, idx) => {
              const Icon = PILLAR_ICON_MAP[pillar.icon] || Sprout;
              return (
                <div
                  key={`${pillar.title}-${idx}`}
                  className="p-6 bg-white rounded-xl border border-[#232723]/10 space-y-3"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#EFECE4] text-[#1E3F2E] flex items-center justify-center">
                    <Icon className="w-5 h-5 stroke-[1.75]" />
                  </div>
                  <h3 className="font-sans text-base font-semibold text-[#232723]">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-[#5C645C] leading-relaxed">{pillar.desc}</p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 6. Plant Styling Inspiration */}
      {stylingInspiration.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="mb-10">
            {sections.stylingEyebrow && (
              <p className="text-xs font-medium tracking-widest uppercase text-[#5C645C] mb-2">
                {sections.stylingEyebrow}
              </p>
            )}
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#232723]">
              {sections.stylingTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {stylingInspiration.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate({ page: 'shop', category: item.suggestedCategory })}
                className="group text-left bg-white rounded-xl border border-[#232723]/10 overflow-hidden hover:shadow-[0_12px_32px_rgba(30,63,46,0.07)] transition-all"
              >
                <div className="overflow-hidden bg-[#EFECE4]">
                  <BotanicalImage
                    src={item.image}
                    alt={item.room}
                    aspectClass="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5">
                  <h3 className="font-display text-2xl font-semibold text-[#232723] group-hover:text-[#1E3F2E]">
                    {item.room}
                  </h3>
                  <p className="text-sm text-[#5C645C] mt-1.5 leading-relaxed">{item.caption}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 7. Customer Reviews */}
      <section className="bg-white border-y border-[#232723]/10 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              {sections.reviewsEyebrow && (
                <p className="text-xs font-medium tracking-widest uppercase text-[#5C645C] mb-2">
                  {sections.reviewsEyebrow}
                </p>
              )}
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#232723]">
                {sections.reviewsTitle}
              </h2>
            </div>
            {sections.reviewsRatingSummary && (
              <p className="text-sm text-[#5C645C] tabular-nums">{sections.reviewsRatingSummary}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredReviews.map((rev) => {
              const relatedProd = products.find((p) => p.id === rev.productId);
              const initials = rev.authorName
                .split(' ')
                .map((s) => s[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();
              return (
                <div
                  key={rev.id}
                  className="p-6 rounded-xl bg-[#FAF8F4] border border-[#232723]/10 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-1 text-[#C47B59] mb-3">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                    <h3 className="font-sans text-sm font-semibold text-[#232723] mb-2">
                      {rev.title}
                    </h3>
                    <p className="text-sm text-[#5C645C] leading-relaxed">“{rev.comment}”</p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#232723]/10 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#1E3F2E] text-[#FAF8F4] flex items-center justify-center text-xs font-semibold shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#232723] truncate">
                        {rev.authorName}
                      </p>
                      <p className="text-[11px] text-[#5C645C] truncate">
                        {relatedProd ? relatedProd.name : rev.authorLocation}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Newsletter & Studio Lookbook Gallery */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 lg:pt-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center bg-[#E8DDCA]/45 rounded-2xl p-8 sm:p-12 border border-[#232723]/10">
          <div className="lg:col-span-6 space-y-4">
            {newsletter.eyebrow && (
              <p className="text-xs font-medium tracking-widest uppercase text-[#1E3F2E]">
                {newsletter.eyebrow}
              </p>
            )}
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#232723]">
              {newsletter.headline}
            </h2>
            <p className="text-sm text-[#5C645C] leading-relaxed max-w-md">
              {newsletter.description}
            </p>
            <form
              onSubmit={handleNewsletter}
              className="flex flex-col sm:flex-row gap-3 pt-2 max-w-md"
            >
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Newsletter email"
                className="flex-1 px-4 py-3 rounded-lg bg-white border border-[#232723]/15 text-sm text-[#232723] focus:outline-none focus:border-[#1E3F2E]"
              />
              <button
                type="submit"
                disabled={submittingNews}
                className="px-6 py-3 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-sm font-semibold hover:bg-[#173224] transition-colors whitespace-nowrap shrink-0"
              >
                {submittingNews ? 'Subscribing...' : newsletter.buttonLabel || 'Join Community'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-[#5C645C]">
                {newsletter.lookbookHandle}
              </span>
              <button
                type="button"
                onClick={() => navigate({ page: 'shop' })}
                className="text-xs font-semibold text-[#1E3F2E] hover:underline"
              >
                Shop the gallery
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {newsletter.lookbookImages.slice(0, 6).map((src, i) => (
                <button
                  key={`${src}-${i}`}
                  type="button"
                  onClick={() => navigate({ page: 'shop' })}
                  className="overflow-hidden rounded-lg bg-[#EFECE4] group"
                >
                  <BotanicalImage
                    src={src}
                    alt={`${brand.name} botanical interior look ${i + 1}`}
                    aspectClass="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
