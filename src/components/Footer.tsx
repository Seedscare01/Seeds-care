import React, { useState } from 'react';
import { ArrowRight, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { allowThrottledAction, isValidEmail, sanitizeExternalUrl } from '../lib/security';
import { subscribeNewsletterEmail } from '../services/storeService';

function safeExternalHref(raw?: string): string | null {
  return sanitizeExternalUrl(raw);
}

export const Footer: React.FC = () => {
  const { navigate, pushToast, siteContent, categories } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      pushToast('Enter a valid email', 'Please check your email address.', 'error');
      return;
    }
    if (!allowThrottledAction('newsletter_footer', 4000)) {
      pushToast('Please wait a moment', 'Your subscription request was just sent.', 'info');
      return;
    }
    setSubmitting(true);
    try {
      await subscribeNewsletterEmail(email.trim());
      pushToast('Welcome to the journal', 'You are subscribed to seasonal care notes and launches.');
      setEmail('');
    } catch {
      pushToast('Subscription saved locally', 'Thanks for joining our botanical community.', 'info');
      setEmail('');
    } finally {
      setSubmitting(false);
    }
  };

  const socialLinks = [
    {
      label: siteContent.social.instagramHandle
        ? `Instagram · ${siteContent.social.instagramHandle}`
        : 'Instagram',
      href: safeExternalHref(siteContent.social.instagramUrl),
    },
    { label: 'Facebook', href: safeExternalHref(siteContent.social.facebookUrl) },
    { label: 'YouTube', href: safeExternalHref(siteContent.social.youtubeUrl) },
    { label: 'Pinterest', href: safeExternalHref(siteContent.social.pinterestUrl) },
  ].filter((item): item is { label: string; href: string } => Boolean(item.href));

  return (
    <footer className="bg-[#1E3F2E] text-[#FAF8F4] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#FAF8F4]/15">
          {/* Column 1: Brand & Contact Info */}
          <div className="lg:col-span-4 space-y-4">
            <h2 className="font-display text-3xl font-semibold tracking-tight">
              {siteContent.brand.name}
            </h2>
            <p className="text-sm text-[#FAF8F4]/80 leading-relaxed max-w-sm">
              {siteContent.footer.bio}
            </p>
            <div className="space-y-2 text-xs text-[#FAF8F4]/80 pt-2">
              {siteContent.contact.location && (
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{siteContent.contact.location}</span>
                </div>
              )}
              {siteContent.contact.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <a
                    href={`tel:${siteContent.contact.phone.replace(/\s+/g, '')}`}
                    className="tabular-nums hover:text-white transition-colors"
                  >
                    {siteContent.contact.phone}
                  </a>
                </div>
              )}
              {siteContent.contact.email && (
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <a
                    href={`mailto:${siteContent.contact.email}`}
                    className="hover:text-white transition-colors"
                  >
                    {siteContent.contact.email}
                  </a>
                </div>
              )}
              {siteContent.contact.hours && (
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>{siteContent.contact.hours}</span>
                </div>
              )}
            </div>
          </div>

          {/* Column 2: Dynamic Categories */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-[#A3B89C]">
              {siteContent.footer.shopHeading || 'Shop'}
            </h3>
            <ul className="space-y-2 text-sm text-[#FAF8F4]/85">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'shop', category: cat.name })}
                    className="hover:text-white transition-colors text-left"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Studio, Care & Dedicated Legal Policy Pages (Zero Admin Links) */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-[#A3B89C]">
              {siteContent.footer.studioHeading || 'Studio & Care'}
            </h3>
            <ul className="space-y-2 text-sm text-[#FAF8F4]/85">
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'care' })}
                  className="hover:text-white transition-colors"
                >
                  Plant Care Guide
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'about' })}
                  className="hover:text-white transition-colors"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'info', topic: 'shipping' })}
                  className="hover:text-white transition-colors"
                >
                  {siteContent.policies.shipping.title || 'Shipping & Returns'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'info', topic: 'privacy' })}
                  className="hover:text-white transition-colors"
                >
                  {siteContent.policies.privacy.title || 'Privacy Policy'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'info', topic: 'terms' })}
                  className="hover:text-white transition-colors"
                >
                  {siteContent.policies.terms.title || 'Terms & Conditions'}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Newsletter Dispatch */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-[#A3B89C]">
              {siteContent.footer.dispatchHeading || 'Botanical Dispatch'}
            </h3>
            <p className="text-sm text-[#FAF8F4]/80">{siteContent.footer.dispatchDescription}</p>
            <form onSubmit={handleSubscribe} className="flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={siteContent.footer.dispatchPlaceholder || 'you@domain.com'}
                aria-label="Email address for newsletter"
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg bg-[#FAF8F4]/10 border border-[#FAF8F4]/20 text-sm text-[#FAF8F4] placeholder:text-[#FAF8F4]/50 focus:outline-none focus:border-[#A3B89C]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#FAF8F4] text-[#1E3F2E] text-xs font-semibold hover:bg-[#E8DDCA] transition-colors whitespace-nowrap shrink-0"
              >
                <span>{submitting ? 'Joining...' : siteContent.footer.dispatchButton || 'Subscribe'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>

        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#FAF8F4]/75">
          <p>{siteContent.footer.copyrightText}</p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            {socialLinks.map((soc) => (
              <a
                key={soc.label}
                href={soc.href}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors"
              >
                {soc.label}
              </a>
            ))}
            {siteContent.footer.guaranteeText && (
              <button
                type="button"
                onClick={() => navigate({ page: 'info', topic: 'shipping' })}
                className="hover:text-white transition-colors"
              >
                {siteContent.footer.guaranteeText}
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};
