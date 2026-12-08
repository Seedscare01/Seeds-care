import React from 'react';
import {
  ArrowRight,
  Clock,
  Droplets,
  Leaf,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sprout,
  Sun,
  Wind,
} from 'lucide-react';
import { BotanicalImage } from '../components/BotanicalImage';
import { useStore } from '../context/StoreContext';
import { CareGuideIconKey } from '../types/store';

const CARE_ICON_MAP: Record<CareGuideIconKey, React.ComponentType<{ className?: string }>> = {
  sun: Sun,
  droplets: Droplets,
  wind: Wind,
  leaf: Leaf,
  sprout: Sprout,
  shield: ShieldCheck,
};

export const CareGuidePage: React.FC = () => {
  const { navigate, siteContent } = useStore();
  const { careGuide } = siteContent;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-4">
          {careGuide.eyebrow && (
            <p className="text-xs font-medium tracking-widest uppercase text-[#1E3F2E]">
              {careGuide.eyebrow}
            </p>
          )}
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#232723] leading-tight text-balance">
            {careGuide.headline}
          </h1>
          <p className="text-base text-[#5C645C] leading-relaxed">{careGuide.description}</p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate({ page: 'shop', category: 'Plant Accessories' })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-sm font-semibold hover:bg-[#173224] transition-colors"
            >
              <span>{careGuide.primaryCta || 'Shop Care Tools & Soil'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'shop', category: 'Gift Sets' })}
              className="px-5 py-2.5 rounded-lg border border-[#232723]/20 text-sm font-semibold text-[#232723] hover:border-[#1E3F2E] hover:text-[#1E3F2E] transition-colors"
            >
              {careGuide.secondaryCta || 'Explore Gift Sets'}
            </button>
          </div>
        </div>
        <div className="lg:col-span-6 rounded-2xl overflow-hidden bg-[#EFECE4] border border-[#232723]/10">
          <BotanicalImage
            src={careGuide.image}
            alt={careGuide.headline}
            aspectClass="aspect-[4/3] w-full object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {careGuide.guides.map((g) => {
          const Icon = CARE_ICON_MAP[g.icon] || Leaf;
          return (
            <div
              key={g.id}
              className="bg-white rounded-2xl border border-[#232723]/10 p-7 space-y-4"
            >
              <div className="w-10 h-10 rounded-lg bg-[#EFECE4] text-[#1E3F2E] flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#232723]">{g.title}</h2>
              <p className="text-sm text-[#5C645C] leading-relaxed">{g.summary}</p>
              {g.tips.length > 0 && (
                <ul className="space-y-2 pt-3 border-t border-[#232723]/10 text-xs text-[#232723]">
                  {g.tips.map((t, idx) => (
                    <li key={`${g.id}-tip-${idx}`}>· {t}</li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
};

export const AboutPage: React.FC = () => {
  const { navigate, siteContent } = useStore();
  const { about, contact, brand } = siteContent;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 items-stretch bg-white rounded-2xl border border-[#232723]/10 overflow-hidden shadow-[0_12px_36px_rgba(30,63,46,0.05)]">
        <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center space-y-4">
          {about.eyebrow && (
            <p className="text-xs font-medium tracking-widest uppercase text-[#1E3F2E]">
              {about.eyebrow}
            </p>
          )}
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#232723] leading-tight text-balance">
            {about.headline}
          </h1>
          {about.paragraphs.map((para, idx) => (
            <p key={idx} className="text-sm text-[#5C645C] leading-relaxed">
              {para}
            </p>
          ))}
          <div className="pt-3">
            <button
              type="button"
              onClick={() => navigate({ page: 'shop' })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-sm font-semibold hover:bg-[#173224] transition-colors"
            >
              <span>{about.ctaLabel || 'Browse the Store'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="lg:col-span-6 min-h-[320px] bg-[#EFECE4]">
          <BotanicalImage
            src={about.image}
            alt={`${brand.name} studio story`}
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Studio Contact & Visit Details */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-xl border border-[#232723]/10 p-6 space-y-2">
          <MapPin className="w-4 h-4 text-[#1E3F2E]" />
          <p className="text-xs font-semibold text-[#232723]">Studio Location</p>
          <p className="text-sm text-[#5C645C] leading-relaxed">{contact.location}</p>
        </div>
        <div className="bg-white rounded-xl border border-[#232723]/10 p-6 space-y-2">
          <Phone className="w-4 h-4 text-[#1E3F2E]" />
          <p className="text-xs font-semibold text-[#232723]">Phone &amp; Concierge</p>
          <a
            href={`tel:${contact.phone.replace(/\s+/g, '')}`}
            className="block text-sm text-[#5C645C] tabular-nums hover:text-[#1E3F2E]"
          >
            {contact.phone}
          </a>
        </div>
        <div className="bg-white rounded-xl border border-[#232723]/10 p-6 space-y-2">
          <Mail className="w-4 h-4 text-[#1E3F2E]" />
          <p className="text-xs font-semibold text-[#232723]">Email</p>
          <a
            href={`mailto:${contact.email}`}
            className="block text-sm text-[#5C645C] hover:text-[#1E3F2E] break-all"
          >
            {contact.email}
          </a>
        </div>
        <div className="bg-white rounded-xl border border-[#232723]/10 p-6 space-y-2">
          <Clock className="w-4 h-4 text-[#1E3F2E]" />
          <p className="text-xs font-semibold text-[#232723]">Studio Hours</p>
          <p className="text-sm text-[#5C645C]">{contact.hours}</p>
        </div>
      </section>
    </main>
  );
};

export const InfoPolicyPage: React.FC<{ topic: 'shipping' | 'privacy' | 'terms' }> = ({
  topic,
}) => {
  const { siteContent, navigate } = useStore();
  const content = siteContent.policies[topic];
  const { contact, brand } = siteContent;

  const policyLinks: { key: 'privacy' | 'terms' | 'shipping'; label: string }[] = [
    { key: 'privacy', label: siteContent.policies.privacy.title || 'Privacy Policy' },
    { key: 'terms', label: siteContent.policies.terms.title || 'Terms & Conditions' },
    { key: 'shipping', label: siteContent.policies.shipping.title || 'Shipping & Returns' },
  ];

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-10">
      <div className="border-b border-[#232723]/12 pb-6 space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C645C]">
          <span>{content.eyebrow}</span>
          {content.lastUpdated && (
            <>
              <span aria-hidden="true">·</span>
              <span>{content.lastUpdated}</span>
            </>
          )}
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#232723] text-balance">
          {content.title}
        </h1>
        <div className="flex flex-wrap items-center gap-2 pt-2">
          {policyLinks.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => navigate({ page: 'info', topic: item.key })}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                topic === item.key
                  ? 'bg-[#1E3F2E] text-[#FAF8F4]'
                  : 'bg-[#EFECE4] text-[#232723] hover:bg-[#E5DFD2]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <article className="divide-y divide-[#232723]/10">
        {content.sections.map((section, idx) => (
          <section key={`${section.heading}-${idx}`} className="py-7 first:pt-2 space-y-2.5">
            <h2 className="font-display text-2xl font-semibold text-[#232723]">
              {String(idx + 1).padStart(2, '0')}. {section.heading}
            </h2>
            <p className="text-[15px] text-[#5C645C] leading-[1.7] whitespace-pre-line">
              {section.body}
            </p>
          </section>
        ))}
      </article>

      <div className="rounded-xl bg-[#EFECE4]/70 border border-[#232723]/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#232723]">Questions about this policy?</p>
          <p className="text-xs text-[#5C645C]">
            Reach {brand.name} at{' '}
            <a href={`mailto:${contact.email}`} className="text-[#1E3F2E] underline">
              {contact.email}
            </a>{' '}
            or call <span className="tabular-nums">{contact.phone}</span>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ page: 'about' })}
          className="px-4 py-2 rounded-lg border border-[#232723]/15 bg-white text-xs font-semibold text-[#232723] hover:border-[#1E3F2E] hover:text-[#1E3F2E] whitespace-nowrap shrink-0"
        >
          Contact Studio
        </button>
      </div>
    </main>
  );
};
