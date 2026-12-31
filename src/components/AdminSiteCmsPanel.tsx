import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  ExternalLink,
  FileText,
  Globe,
  Home,
  LayoutGrid,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { BotanicalImage } from './BotanicalImage';
import { useStore } from '../context/StoreContext';
import { DEFAULT_SITE_CONTENT } from '../data/defaultSiteContent';
import { IMG } from '../data/seedCatalog';
import {
  sanitizeImageUrl,
  validateImageUploadFile,
  verifyImageMagicBytes,
} from '../lib/security';
import { uploadProductImage } from '../services/storeService';
import {
  CareGuideIconKey,
  PillarIconKey,
  PolicyDocument,
  SiteContent,
} from '../types/store';

type CmsSubTab = 'brand' | 'home' | 'story' | 'policies' | 'footer';
type PolicyKey = 'privacy' | 'terms' | 'shipping';

const STUDIO_IMAGES: { label: string; src: string }[] = [
  { label: 'Hero Living', src: IMG.heroLiving },
  { label: 'Sanctuary', src: IMG.promoSanctuary },
  { label: 'Monstera', src: IMG.monstera },
  { label: 'Fiddle Leaf', src: IMG.fiddleLeaf },
  { label: 'Ceramic Pots', src: IMG.ceramicPots },
  { label: 'Hanging Macrame', src: IMG.hangingMacrame },
  { label: 'Succulents', src: IMG.succulents },
  { label: 'Care Tools', src: IMG.careTools },
  { label: 'Balcony Palm', src: IMG.areca },
  { label: 'Snake Plant', src: IMG.snakePlant },
];

const PILLAR_ICONS: { value: PillarIconKey; label: string }[] = [
  { value: 'sprout', label: 'Sprout' },
  { value: 'shield', label: 'Shield' },
  { value: 'package', label: 'Package' },
  { value: 'book', label: 'Book' },
  { value: 'leaf', label: 'Leaf' },
  { value: 'sun', label: 'Sun' },
];

const CARE_ICONS: { value: CareGuideIconKey; label: string }[] = [
  { value: 'sun', label: 'Sun / Light' },
  { value: 'droplets', label: 'Watering' },
  { value: 'wind', label: 'Humidity / Air' },
  { value: 'leaf', label: 'Leaf / Soil' },
  { value: 'sprout', label: 'Growth' },
  { value: 'shield', label: 'Protection' },
];

const inputClass =
  'w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm text-[#232723] focus:outline-none focus:border-[#1E3F2E]';
const labelClass = 'block text-xs font-medium text-[#5E665E] mb-1';

interface ImageFieldProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  slotKey: string;
}

const CmsImageField: React.FC<ImageFieldProps> = ({ label, value, onChange, slotKey }) => {
  const { pushToast } = useStore();
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validation = validateImageUploadFile(file);
    if (!validation.ok) {
      pushToast('Invalid image file', validation.error, 'error');
      return;
    }

    const magicValid = await verifyImageMagicBytes(file);
    if (!magicValid) {
      pushToast(
        'Invalid image content',
        'The uploaded file does not match a valid JPG, PNG, WebP, or GIF image.',
        'error'
      );
      return;
    }

    setUploading(true);
    try {
      const url = await uploadProductImage(file, `cms-${slotKey}`);
      const safeUrl = sanitizeImageUrl(url);
      if (!safeUrl) {
        pushToast('Rejected image URL', 'Uploaded file returned an unsafe URL.', 'error');
        return;
      }
      onChange(safeUrl);
      pushToast('Image uploaded', 'Updated image URL in draft.');
    } catch {
      pushToast(
        'Use URL or studio preset',
        'Direct Storage upload requires Firebase Storage rules; paste an image URL or pick a studio photo below.',
        'info'
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <label className={labelClass}>{label}</label>
      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <div className="w-28 h-20 rounded-lg overflow-hidden bg-[#EFECE4] border border-[#232723]/10 shrink-0">
          <BotanicalImage src={value} alt={label} className="w-full h-full object-cover" />
        </div>
        <div className="flex-1 w-full space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="https://... or /src/assets/images/..."
              className={inputClass}
            />
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#1E3F2E]/25 bg-white text-xs font-semibold text-[#1E3F2E] hover:bg-[#EFECE4] cursor-pointer whitespace-nowrap shrink-0">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? '...' : 'Upload'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleUpload}
                className="hidden"
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {STUDIO_IMAGES.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => onChange(preset.src)}
                className={`px-2 py-1 rounded text-[11px] font-medium border transition-colors ${
                  value === preset.src
                    ? 'bg-[#1E3F2E] text-[#FAF8F4] border-[#1E3F2E]'
                    : 'bg-[#FAF8F4] text-[#5E665E] border-[#232723]/12 hover:border-[#1E3F2E]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const AdminSiteCmsPanel: React.FC = () => {
  const { siteContent, persistSiteContent, resetSiteContent, categories, navigate, pushToast } =
    useStore();
  const [subTab, setSubTab] = useState<CmsSubTab>('brand');
  const [policyKey, setPolicyKey] = useState<PolicyKey>('privacy');
  const [draft, setDraft] = useState<SiteContent>(siteContent);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const dirtyRef = useRef(false);

  useEffect(() => {
    if (!dirtyRef.current) {
      setDraft(siteContent);
    }
  }, [siteContent]);

  const patchDraft = (updater: (prev: SiteContent) => SiteContent) => {
    setDraft((prev) => updater(prev));
    dirtyRef.current = true;
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await persistSiteContent(draft);
      dirtyRef.current = false;
      setDirty(false);
      pushToast('Website content published', 'All changes are now live on the storefront.');
    } catch {
      pushToast('Save failed', 'Verify your admin sign-in and Firestore connection.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    setSaving(true);
    try {
      await resetSiteContent();
      setDraft(DEFAULT_SITE_CONTENT);
      dirtyRef.current = false;
      setDirty(false);
      pushToast('Defaults restored', 'Website content has been reset to factory defaults.', 'info');
    } catch {
      pushToast('Reset failed', 'Please try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const activePolicy: PolicyDocument = draft.policies[policyKey];

  const updateActivePolicy = (updater: (prev: PolicyDocument) => PolicyDocument) => {
    patchDraft((prev) => ({
      ...prev,
      policies: {
        ...prev.policies,
        [policyKey]: updater(prev.policies[policyKey]),
      },
    }));
  };

  const subTabs: { id: CmsSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'brand', label: 'Brand, Contact & WhatsApp', icon: Globe },
    { id: 'home', label: 'Homepage & Banners', icon: Home },
    { id: 'story', label: 'About & Care Guide', icon: BookOpen },
    { id: 'policies', label: 'Privacy, Terms & Shipping', icon: FileText },
    { id: 'footer', label: 'Footer & Copyright', icon: LayoutGrid },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Publish Actions */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#232723]/10">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#232723]">
            Site Content Studio (A–Z)
          </h1>
          <p className="text-sm text-[#5E665E] mt-1">
            Edit contact details, brand name, homepage sections, about story, care guide, legal policies, and footer live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {dirty && (
            <span className="text-xs font-medium text-[#C47B59] mr-1">Unsaved edits</span>
          )}
          <button
            type="button"
            onClick={handleResetDefaults}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#232723]/15 bg-white text-xs font-semibold text-[#232723] hover:bg-[#EFECE4] disabled:opacity-60 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-xs font-semibold hover:bg-[#163022] disabled:opacity-60 whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Publishing...' : 'Publish All Changes'}</span>
          </button>
        </div>
      </div>

      {/* CMS Sub-Tabs */}
      <div className="flex items-center gap-1.5 p-1.5 bg-[#EFECE4]/80 rounded-xl overflow-x-auto">
        {subTabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                subTab === t.id
                  ? 'bg-white text-[#1E3F2E] shadow-sm'
                  : 'text-[#5E665E] hover:text-[#232723]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUB-TAB 1: BRAND, CONTACT, SOCIAL & WHATSAPP */}
      {subTab === 'brand' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-[#232723]/10 p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#232723]">
              Brand &amp; Top Announcement
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Store Brand Name</label>
                <input
                  type="text"
                  value={draft.brand.name}
                  onChange={(e) =>
                    patchDraft((p) => ({ ...p, brand: { ...p.brand, name: e.target.value } }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Legal Company Name</label>
                <input
                  type="text"
                  value={draft.brand.legalName}
                  onChange={(e) =>
                    patchDraft((p) => ({ ...p, brand: { ...p.brand, legalName: e.target.value } }))
                  }
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Store Tagline (Browser Tab Subtitle)</label>
              <input
                type="text"
                value={draft.brand.tagline}
                onChange={(e) =>
                  patchDraft((p) => ({ ...p, brand: { ...p.brand, tagline: e.target.value } }))
                }
                className={inputClass}
              />
            </div>

            <div className="pt-3 border-t border-[#232723]/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#232723]">Top Announcement Bar</span>
                <label className="inline-flex items-center gap-2 text-xs text-[#232723] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.announcement.enabled}
                    onChange={(e) =>
                      patchDraft((p) => ({
                        ...p,
                        announcement: { ...p.announcement, enabled: e.target.checked },
                      }))
                    }
                    className="accent-[#1E3F2E]"
                  />
                  <span>Show Bar</span>
                </label>
              </div>
              <input
                type="text"
                value={draft.announcement.text}
                onChange={(e) =>
                  patchDraft((p) => ({
                    ...p,
                    announcement: { ...p.announcement, text: e.target.value },
                  }))
                }
                placeholder="Free shipping above ₹1,999..."
                className={inputClass}
              />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#232723]/10 p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#232723]">
              Contact Info &amp; Studio Location
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Contact Phone Number</label>
                <input
                  type="text"
                  value={draft.contact.phone}
                  onChange={(e) =>
                    patchDraft((p) => ({ ...p, contact: { ...p.contact, phone: e.target.value } }))
                  }
                  placeholder="+91 98765 43210"
                  className={`${inputClass} tabular-nums`}
                />
              </div>
              <div>
                <label className={labelClass}>Support Email Address</label>
                <input
                  type="email"
                  value={draft.contact.email}
                  onChange={(e) =>
                    patchDraft((p) => ({ ...p, contact: { ...p.contact, email: e.target.value } }))
                  }
                  placeholder="concierge@seedscare.in"
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Studio / Nursery Location Address</label>
              <input
                type="text"
                value={draft.contact.location}
                onChange={(e) =>
                  patchDraft((p) => ({
                    ...p,
                    contact: { ...p.contact, location: e.target.value },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Business Hours</label>
              <input
                type="text"
                value={draft.contact.hours}
                onChange={(e) =>
                  patchDraft((p) => ({ ...p, contact: { ...p.contact, hours: e.target.value } }))
                }
                className={inputClass}
              />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#232723]/10 p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#232723]">
              Social Media Profiles
            </h2>
            <p className="text-xs text-[#5E665E]">
              Leave any URL blank to hide that social network from the storefront footer.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Instagram Handle</label>
                <input
                  type="text"
                  value={draft.social.instagramHandle}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      social: { ...p.social, instagramHandle: e.target.value },
                    }))
                  }
                  placeholder="@seedscare"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Instagram URL</label>
                <input
                  type="text"
                  value={draft.social.instagramUrl}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      social: { ...p.social, instagramUrl: e.target.value },
                    }))
                  }
                  placeholder="https://instagram.com/..."
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Facebook URL</label>
                <input
                  type="text"
                  value={draft.social.facebookUrl}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      social: { ...p.social, facebookUrl: e.target.value },
                    }))
                  }
                  placeholder="https://facebook.com/..."
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>YouTube URL</label>
                <input
                  type="text"
                  value={draft.social.youtubeUrl}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      social: { ...p.social, youtubeUrl: e.target.value },
                    }))
                  }
                  placeholder="https://youtube.com/..."
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Pinterest / X URL</label>
                <input
                  type="text"
                  value={draft.social.pinterestUrl}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      social: { ...p.social, pinterestUrl: e.target.value },
                    }))
                  }
                  placeholder="https://pinterest.com/..."
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#232723]/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#232723]">
                Floating WhatsApp Chat
              </h2>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E3F2E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.whatsapp.enabled}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      whatsapp: { ...p.whatsapp, enabled: e.target.checked },
                    }))
                  }
                  className="accent-[#1E3F2E]"
                />
                <span>Enabled</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>WhatsApp Number (with country code)</label>
                <input
                  type="text"
                  value={draft.whatsapp.phone}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      whatsapp: { ...p.whatsapp, phone: e.target.value },
                    }))
                  }
                  placeholder="919876543210"
                  className={`${inputClass} tabular-nums`}
                />
              </div>
              <div>
                <label className={labelClass}>Floating Button Label</label>
                <input
                  type="text"
                  value={draft.whatsapp.label}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      whatsapp: { ...p.whatsapp, label: e.target.value },
                    }))
                  }
                  placeholder="Chat on WhatsApp"
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Pre-filled Customer Greeting Message</label>
              <textarea
                rows={3}
                value={draft.whatsapp.message}
                onChange={(e) =>
                  patchDraft((p) => ({
                    ...p,
                    whatsapp: { ...p.whatsapp, message: e.target.value },
                  }))
                }
                className={inputClass}
              />
            </div>
          </div>

          {/* Header Navigation Headings Editor */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-[#232723]/10 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#232723]">
                  Header Navigation Headings
                </h2>
                <p className="text-xs text-[#5E665E] mt-0.5">
                  Rename, reorder, add, or remove the top menu links shown on Desktop &amp; Mobile (max 8).
                </p>
              </div>
              <button
                type="button"
                disabled={(draft.headerNav || []).length >= 8}
                onClick={() =>
                  patchDraft((p) => ({
                    ...p,
                    headerNav: [
                      ...(p.headerNav || []),
                      { id: `nav-${Date.now()}`, label: 'New Heading', category: '' },
                    ].slice(0, 8),
                  }))
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#1E3F2E] text-xs font-semibold text-[#1E3F2E] hover:bg-[#F2EDE4] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Heading</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {(draft.headerNav || []).map((item, idx) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center p-3 rounded-xl bg-[#FAF8F4] border border-[#232723]/10"
                >
                  <div className="md:col-span-5">
                    <label className="block text-[11px] font-medium text-[#5E665E] mb-1">
                      Heading Text (shown in top menu)
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={item.label}
                      onChange={(e) =>
                        patchDraft((p) => ({
                          ...p,
                          headerNav: (p.headerNav || []).map((n, i) =>
                            i === idx ? { ...n, label: e.target.value } : n
                          ),
                        }))
                      }
                      placeholder="e.g. Plants"
                      className={inputClass}
                    />
                  </div>
                  <div className="md:col-span-5">
                    <label className="block text-[11px] font-medium text-[#5E665E] mb-1">
                      Shows Products From
                    </label>
                    <select
                      value={item.category}
                      onChange={(e) =>
                        patchDraft((p) => ({
                          ...p,
                          headerNav: (p.headerNav || []).map((n, i) =>
                            i === idx ? { ...n, category: e.target.value } : n
                          ),
                        }))
                      }
                      className={inputClass}
                    >
                      <option value="">All Products (Shop All)</option>
                      <option value="Plants">Plants (Indoor, Outdoor, Succulents, Hanging)</option>
                      <option value="Planters">Planters (Ceramic, Fiber, Terracotta, Cement)</option>
                      <option value="Artificial Plants">Artificial Plants Only</option>
                      <option value="Indoor Plants">Indoor Plants</option>
                      <option value="Outdoor Plants">Outdoor Plants</option>
                      <option value="Succulents">Succulents</option>
                      <option value="Hanging Planters">Hanging Planters</option>
                      <option value="Ceramic Pots">Ceramic Pots</option>
                      <option value="Fiber Pots">Fiber Pots</option>
                      <option value="Terracotta Pots">Terracotta Pots</option>
                      <option value="Cement Pots">Cement Pots</option>
                      <option value="Plant Accessories">Plant Accessories</option>
                      <option value="Gift Sets">Gift Sets</option>
                    </select>
                  </div>
                  <div className="md:col-span-2 flex items-center justify-end gap-1 md:pt-5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      aria-label="Move heading up"
                      onClick={() =>
                        patchDraft((p) => {
                          const arr = [...(p.headerNav || [])];
                          if (idx <= 0) return p;
                          [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                          return { ...p, headerNav: arr };
                        })
                      }
                      className="w-8 h-8 rounded-lg border border-[#232723]/12 bg-white flex items-center justify-center text-[#5E665E] hover:text-[#232723] disabled:opacity-35"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === (draft.headerNav || []).length - 1}
                      aria-label="Move heading down"
                      onClick={() =>
                        patchDraft((p) => {
                          const arr = [...(p.headerNav || [])];
                          if (idx >= arr.length - 1) return p;
                          [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
                          return { ...p, headerNav: arr };
                        })
                      }
                      className="w-8 h-8 rounded-lg border border-[#232723]/12 bg-white flex items-center justify-center text-[#5E665E] hover:text-[#232723] disabled:opacity-35"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={(draft.headerNav || []).length <= 1}
                      aria-label="Delete heading"
                      onClick={() =>
                        patchDraft((p) => ({
                          ...p,
                          headerNav: (p.headerNav || []).filter((_, i) => i !== idx),
                        }))
                      }
                      className="w-8 h-8 rounded-lg border border-[#C07452]/25 bg-white flex items-center justify-center text-[#C07452] hover:bg-[#C07452]/10 disabled:opacity-35"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Dropdown Sub-Items Editor */}
                  <div className="md:col-span-12 pt-2.5 border-t border-[#232723]/8 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#1E3F2E]">
                        Dropdown Options on Hover ({(item.subItems || []).length})
                      </span>
                      <button
                        type="button"
                        disabled={(item.subItems || []).length >= 10}
                        onClick={() =>
                          patchDraft((p) => ({
                            ...p,
                            headerNav: (p.headerNav || []).map((n, i) =>
                              i === idx
                                ? {
                                    ...n,
                                    subItems: [
                                      ...(n.subItems || []),
                                      {
                                        id: `sub-${Date.now()}`,
                                        label: 'New Option',
                                        category: 'Indoor Plants',
                                      },
                                    ].slice(0, 10),
                                  }
                                : n
                            ),
                          }))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E3F2E] hover:underline disabled:opacity-40"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Dropdown Option</span>
                      </button>
                    </div>

                    {(item.subItems || []).length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(item.subItems || []).map((sub, sIdx) => (
                          <div
                            key={sub.id}
                            className="flex items-center gap-2 bg-white p-2 rounded-lg border border-[#232723]/10"
                          >
                            <input
                              type="text"
                              maxLength={40}
                              value={sub.label}
                              onChange={(e) =>
                                patchDraft((p) => ({
                                  ...p,
                                  headerNav: (p.headerNav || []).map((n, i) =>
                                    i === idx
                                      ? {
                                          ...n,
                                          subItems: (n.subItems || []).map((s, si) =>
                                            si === sIdx ? { ...s, label: e.target.value } : s
                                          ),
                                        }
                                      : n
                                  ),
                                }))
                              }
                              placeholder="Option label"
                              className="w-full min-w-0 px-2.5 py-1.5 rounded bg-[#FAF8F4] border border-[#232723]/12 text-xs"
                            />
                            <select
                              aria-label="Dropdown category target"
                              value={sub.category}
                              onChange={(e) =>
                                patchDraft((p) => ({
                                  ...p,
                                  headerNav: (p.headerNav || []).map((n, i) =>
                                    i === idx
                                      ? {
                                          ...n,
                                          subItems: (n.subItems || []).map((s, si) =>
                                            si === sIdx ? { ...s, category: e.target.value } : s
                                          ),
                                        }
                                      : n
                                  ),
                                }))
                              }
                              className="px-2 py-1.5 rounded bg-[#FAF8F4] border border-[#232723]/12 text-xs shrink-0"
                            >
                              <option value="Indoor Plants">Indoor Plants</option>
                              <option value="Outdoor Plants">Outdoor Plants</option>
                              <option value="Succulents">Succulents</option>
                              <option value="Hanging Planters">Hanging Planters</option>
                              <option value="Ceramic Pots">Ceramic Pots</option>
                              <option value="Fiber Pots">Fiber Pots</option>
                              <option value="Terracotta Pots">Terracotta Pots</option>
                              <option value="Cement Pots">Cement Pots</option>
                              <option value="Artificial Plants">Artificial Plants</option>
                              <option value="Plant Accessories">Plant Accessories</option>
                              <option value="Gift Sets">Gift Sets</option>
                              <option value="Plants">All Plants</option>
                              <option value="Planters">All Planters</option>
                              <option value="">Shop All</option>
                            </select>
                            <button
                              type="button"
                              aria-label="Delete dropdown option"
                              onClick={() =>
                                patchDraft((p) => ({
                                  ...p,
                                  headerNav: (p.headerNav || []).map((n, i) =>
                                    i === idx
                                      ? {
                                          ...n,
                                          subItems: (n.subItems || []).filter((_, si) => si !== sIdx),
                                        }
                                      : n
                                  ),
                                }))
                              }
                              className="p-1.5 rounded text-[#C07452] hover:bg-[#C07452]/10 shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[#5E665E]">
              Tip: Click <strong>Save All Changes</strong> at the top to publish updated header menu headings immediately.
            </p>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: HOMEPAGE & BANNERS */}
      {subTab === 'home' && (
        <div className="space-y-6">
          {/* Hero Section */}
          <div className="bg-white rounded-xl border border-[#232723]/10 p-6 space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#232723]">Hero Section</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Hero Eyebrow</label>
                <input
                  type="text"
                  value={draft.hero.eyebrow}
                  onChange={(e) =>
                    patchDraft((p) => ({ ...p, hero: { ...p.hero, eyebrow: e.target.value } }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Hero Headline</label>
                <input
                  type="text"
                  value={draft.hero.headline}
                  onChange={(e) =>
                    patchDraft((p) => ({ ...p, hero: { ...p.hero, headline: e.target.value } }))
                  }
                  className={inputClass}
                />
              </div>
              <div className="md:col-span-2">
                <label className={labelClass}>Hero Subheading</label>
                <textarea
                  rows={2}
                  value={draft.hero.subheading}
                  onChange={(e) =>
                    patchDraft((p) => ({ ...p, hero: { ...p.hero, subheading: e.target.value } }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Primary CTA Button Label</label>
                <input
                  type="text"
                  value={draft.hero.primaryCta}
                  onChange={(e) =>
                    patchDraft((p) => ({ ...p, hero: { ...p.hero, primaryCta: e.target.value } }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Secondary CTA Button Label</label>
                <input
                  type="text"
                  value={draft.hero.secondaryCta}
                  onChange={(e) =>
                    patchDraft((p) => ({ ...p, hero: { ...p.hero, secondaryCta: e.target.value } }))
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <CmsImageField
              label="Hero Feature Image"
              value={draft.hero.image}
              slotKey="hero"
              onChange={(url) => patchDraft((p) => ({ ...p, hero: { ...p.hero, image: url } }))}
            />

            <div className="pt-4 border-t border-[#232723]/10 space-y-3">
              <p className="text-xs font-semibold text-[#232723]">Hero Trust Metrics (3 columns)</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {draft.hero.stats.slice(0, 3).map((st, idx) => (
                  <div key={idx} className="p-3 rounded-lg bg-[#FAF8F4] border border-[#232723]/10 space-y-2">
                    <input
                      type="text"
                      value={st.value}
                      onChange={(e) =>
                        patchDraft((p) => ({
                          ...p,
                          hero: {
                            ...p.hero,
                            stats: p.hero.stats.map((s, i) =>
                              i === idx ? { ...s, value: e.target.value } : s
                            ),
                          },
                        }))
                      }
                      placeholder="14-Day"
                      className="w-full px-2.5 py-1.5 rounded bg-white border border-[#232723]/12 text-xs font-semibold"
                    />
                    <input
                      type="text"
                      value={st.label}
                      onChange={(e) =>
                        patchDraft((p) => ({
                          ...p,
                          hero: {
                            ...p.hero,
                            stats: p.hero.stats.map((s, i) =>
                              i === idx ? { ...s, label: e.target.value } : s
                            ),
                          },
                        }))
                      }
                      placeholder="Live Plant Guarantee"
                      className="w-full px-2.5 py-1.5 rounded bg-white border border-[#232723]/12 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section Headings */}
          <div className="bg-white rounded-xl border border-[#232723]/10 p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#232723]">
              Homepage Section Titles
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Categories Eyebrow</label>
                <input
                  type="text"
                  value={draft.sections.categoriesEyebrow}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      sections: { ...p.sections, categoriesEyebrow: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Categories Heading</label>
                <input
                  type="text"
                  value={draft.sections.categoriesTitle}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      sections: { ...p.sections, categoriesTitle: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Best Sellers Heading</label>
                <input
                  type="text"
                  value={draft.sections.bestSellersTitle}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      sections: { ...p.sections, bestSellersTitle: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>New Arrivals Heading</label>
                <input
                  type="text"
                  value={draft.sections.newArrivalsTitle}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      sections: { ...p.sections, newArrivalsTitle: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Reviews Section Heading</label>
                <input
                  type="text"
                  value={draft.sections.reviewsTitle}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      sections: { ...p.sections, reviewsTitle: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Reviews Rating Summary Line</label>
                <input
                  type="text"
                  value={draft.sections.reviewsRatingSummary}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      sections: { ...p.sections, reviewsRatingSummary: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Promotional Banner */}
          <div className="bg-white rounded-xl border border-[#232723]/10 p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#232723]">
              Promotional Campaign Banner
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Eyebrow</label>
                <input
                  type="text"
                  value={draft.promo.eyebrow}
                  onChange={(e) =>
                    patchDraft((p) => ({ ...p, promo: { ...p.promo, eyebrow: e.target.value } }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>CTA Button Label</label>
                <input
                  type="text"
                  value={draft.promo.ctaLabel}
                  onChange={(e) =>
                    patchDraft((p) => ({ ...p, promo: { ...p.promo, ctaLabel: e.target.value } }))
                  }
                  className={inputClass}
                />
              </div>
              <div className="md:col-span-2">
                <label className={labelClass}>Banner Headline</label>
                <input
                  type="text"
                  value={draft.promo.headline}
                  onChange={(e) =>
                    patchDraft((p) => ({ ...p, promo: { ...p.promo, headline: e.target.value } }))
                  }
                  className={inputClass}
                />
              </div>
              <div className="md:col-span-2">
                <label className={labelClass}>Banner Description</label>
                <textarea
                  rows={2}
                  value={draft.promo.description}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      promo: { ...p.promo, description: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>
            <CmsImageField
              label="Promotional Banner Image"
              value={draft.promo.image}
              slotKey="promo"
              onChange={(url) => patchDraft((p) => ({ ...p, promo: { ...p.promo, image: url } }))}
            />
          </div>

          {/* Why Choose Us Pillars */}
          <div className="bg-white rounded-xl border border-[#232723]/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#232723]">
                Why Choose Us Pillars ({draft.whyChooseUs.length}/6)
              </h2>
              {draft.whyChooseUs.length < 6 && (
                <button
                  type="button"
                  onClick={() =>
                    patchDraft((p) => ({
                      ...p,
                      whyChooseUs: [
                        ...p.whyChooseUs,
                        { icon: 'sprout', title: 'New Benefit', desc: 'Describe this benefit.' },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Pillar</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {draft.whyChooseUs.map((pillar, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-[#FAF8F4] border border-[#232723]/10 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={pillar.icon}
                      onChange={(e) =>
                        patchDraft((p) => ({
                          ...p,
                          whyChooseUs: p.whyChooseUs.map((item, i) =>
                            i === idx ? { ...item, icon: e.target.value as PillarIconKey } : item
                          ),
                        }))
                      }
                      className="px-2.5 py-1.5 rounded bg-white border border-[#232723]/15 text-xs"
                    >
                      {PILLAR_ICONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        patchDraft((p) => ({
                          ...p,
                          whyChooseUs: p.whyChooseUs.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-[#C47B59] hover:text-[#9E593A] p-1"
                      aria-label="Remove pillar"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={pillar.title}
                    onChange={(e) =>
                      patchDraft((p) => ({
                        ...p,
                        whyChooseUs: p.whyChooseUs.map((item, i) =>
                          i === idx ? { ...item, title: e.target.value } : item
                        ),
                      }))
                    }
                    placeholder="Pillar title"
                    className="w-full px-3 py-2 rounded bg-white border border-[#232723]/15 text-sm font-medium"
                  />
                  <textarea
                    rows={2}
                    value={pillar.desc}
                    onChange={(e) =>
                      patchDraft((p) => ({
                        ...p,
                        whyChooseUs: p.whyChooseUs.map((item, i) =>
                          i === idx ? { ...item, desc: e.target.value } : item
                        ),
                      }))
                    }
                    placeholder="Description"
                    className="w-full px-3 py-2 rounded bg-white border border-[#232723]/15 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Styling Inspiration & Newsletter */}
          <div className="bg-white rounded-xl border border-[#232723]/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#232723]">
                Plant Styling Inspiration ({draft.stylingInspiration.length}/6)
              </h2>
              {draft.stylingInspiration.length < 6 && (
                <button
                  type="button"
                  onClick={() =>
                    patchDraft((p) => ({
                      ...p,
                      stylingInspiration: [
                        ...p.stylingInspiration,
                        {
                          id: `style-${Date.now()}`,
                          room: 'Reading Nook',
                          caption: 'Warm ceramic planters paired with low-light greenery.',
                          image: IMG.heroLiving,
                          suggestedCategory: 'Indoor Plants',
                        },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Room</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {draft.stylingInspiration.map((card, idx) => (
                <div
                  key={card.id}
                  className="p-4 rounded-xl bg-[#FAF8F4] border border-[#232723]/10 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={card.room}
                      onChange={(e) =>
                        patchDraft((p) => ({
                          ...p,
                          stylingInspiration: p.stylingInspiration.map((item, i) =>
                            i === idx ? { ...item, room: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="Room title"
                      className="flex-1 px-3 py-1.5 rounded bg-white border border-[#232723]/15 text-sm font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        patchDraft((p) => ({
                          ...p,
                          stylingInspiration: p.stylingInspiration.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-[#C47B59] p-1"
                      aria-label="Remove room card"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={card.caption}
                    onChange={(e) =>
                      patchDraft((p) => ({
                        ...p,
                        stylingInspiration: p.stylingInspiration.map((item, i) =>
                          i === idx ? { ...item, caption: e.target.value } : item
                        ),
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded bg-white border border-[#232723]/15 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={card.suggestedCategory}
                      onChange={(e) =>
                        patchDraft((p) => ({
                          ...p,
                          stylingInspiration: p.stylingInspiration.map((item, i) =>
                            i === idx ? { ...item, suggestedCategory: e.target.value } : item
                          ),
                        }))
                      }
                      className="px-2.5 py-1.5 rounded bg-white border border-[#232723]/15 text-xs"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.name}>
                          Link: {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={card.image}
                      onChange={(e) =>
                        patchDraft((p) => ({
                          ...p,
                          stylingInspiration: p.stylingInspiration.map((item, i) =>
                            i === idx ? { ...item, image: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="Image URL"
                      className="px-2.5 py-1.5 rounded bg-white border border-[#232723]/15 text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Newsletter & Lookbook */}
          <div className="bg-white rounded-xl border border-[#232723]/10 p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#232723]">
              Homepage Newsletter &amp; Lookbook
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Eyebrow</label>
                <input
                  type="text"
                  value={draft.newsletter.eyebrow}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      newsletter: { ...p.newsletter, eyebrow: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Headline</label>
                <input
                  type="text"
                  value={draft.newsletter.headline}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      newsletter: { ...p.newsletter, headline: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div className="md:col-span-2">
                <label className={labelClass}>Description</label>
                <textarea
                  rows={2}
                  value={draft.newsletter.description}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      newsletter: { ...p.newsletter, description: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Button Label</label>
                <input
                  type="text"
                  value={draft.newsletter.buttonLabel}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      newsletter: { ...p.newsletter, buttonLabel: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Lookbook Handle Label</label>
                <input
                  type="text"
                  value={draft.newsletter.lookbookHandle}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      newsletter: { ...p.newsletter, lookbookHandle: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: ABOUT US & CARE GUIDE */}
      {subTab === 'story' && (
        <div className="space-y-6">
          {/* About Us */}
          <div className="bg-white rounded-xl border border-[#232723]/10 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#232723]">About Us Page</h2>
              <button
                type="button"
                onClick={() => navigate({ page: 'about' })}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3F2E] hover:underline"
              >
                <span>Preview About Page</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Eyebrow</label>
                <input
                  type="text"
                  value={draft.about.eyebrow}
                  onChange={(e) =>
                    patchDraft((p) => ({ ...p, about: { ...p.about, eyebrow: e.target.value } }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>CTA Button Label</label>
                <input
                  type="text"
                  value={draft.about.ctaLabel}
                  onChange={(e) =>
                    patchDraft((p) => ({ ...p, about: { ...p.about, ctaLabel: e.target.value } }))
                  }
                  className={inputClass}
                />
              </div>
              <div className="md:col-span-2">
                <label className={labelClass}>Headline</label>
                <input
                  type="text"
                  value={draft.about.headline}
                  onChange={(e) =>
                    patchDraft((p) => ({ ...p, about: { ...p.about, headline: e.target.value } }))
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#232723]">
                  Story Paragraphs ({draft.about.paragraphs.length}/6)
                </span>
                {draft.about.paragraphs.length < 6 && (
                  <button
                    type="button"
                    onClick={() =>
                      patchDraft((p) => ({
                        ...p,
                        about: { ...p.about, paragraphs: [...p.about.paragraphs, ''] },
                      }))
                    }
                    className="inline-flex items-center gap-1 px-3 py-1 rounded bg-[#EFECE4] text-xs font-semibold text-[#1E3F2E]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Paragraph</span>
                  </button>
                )}
              </div>
              {draft.about.paragraphs.map((para, idx) => (
                <div key={idx} className="flex gap-2 items-start">
                  <textarea
                    rows={3}
                    value={para}
                    onChange={(e) =>
                      patchDraft((p) => ({
                        ...p,
                        about: {
                          ...p.about,
                          paragraphs: p.about.paragraphs.map((v, i) =>
                            i === idx ? e.target.value : v
                          ),
                        },
                      }))
                    }
                    className={inputClass}
                  />
                  {draft.about.paragraphs.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        patchDraft((p) => ({
                          ...p,
                          about: {
                            ...p.about,
                            paragraphs: p.about.paragraphs.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                      className="p-2 text-[#C47B59] hover:bg-[#EFECE4] rounded-lg"
                      aria-label="Remove paragraph"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <CmsImageField
              label="About Page Feature Image"
              value={draft.about.image}
              slotKey="about"
              onChange={(url) => patchDraft((p) => ({ ...p, about: { ...p.about, image: url } }))}
            />
          </div>

          {/* Plant Care Guide */}
          <div className="bg-white rounded-xl border border-[#232723]/10 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#232723]">
                Plant Care Guide Page
              </h2>
              <button
                type="button"
                onClick={() => navigate({ page: 'care' })}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3F2E] hover:underline"
              >
                <span>Preview Care Guide</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Eyebrow</label>
                <input
                  type="text"
                  value={draft.careGuide.eyebrow}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      careGuide: { ...p.careGuide, eyebrow: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Headline</label>
                <input
                  type="text"
                  value={draft.careGuide.headline}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      careGuide: { ...p.careGuide, headline: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div className="md:col-span-2">
                <label className={labelClass}>Intro Description</label>
                <textarea
                  rows={2}
                  value={draft.careGuide.description}
                  onChange={(e) =>
                    patchDraft((p) => ({
                      ...p,
                      careGuide: { ...p.careGuide, description: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <CmsImageField
              label="Care Guide Hero Image"
              value={draft.careGuide.image}
              slotKey="care"
              onChange={(url) =>
                patchDraft((p) => ({ ...p, careGuide: { ...p.careGuide, image: url } }))
              }
            />

            <div className="pt-4 border-t border-[#232723]/10 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#232723]">
                  Care Guide Cards ({draft.careGuide.guides.length}/8)
                </span>
                {draft.careGuide.guides.length < 8 && (
                  <button
                    type="button"
                    onClick={() =>
                      patchDraft((p) => ({
                        ...p,
                        careGuide: {
                          ...p.careGuide,
                          guides: [
                            ...p.careGuide.guides,
                            {
                              id: `guide-${Date.now()}`,
                              icon: 'leaf',
                              title: 'New Care Topic',
                              summary: 'Short explanation of this plant care habit.',
                              tips: ['Tip 1'],
                            },
                          ],
                        },
                      }))
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Care Guide Card</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {draft.careGuide.guides.map((guide, gIdx) => (
                  <div
                    key={guide.id}
                    className="p-4 rounded-xl bg-[#FAF8F4] border border-[#232723]/10 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={guide.icon}
                        onChange={(e) =>
                          patchDraft((p) => ({
                            ...p,
                            careGuide: {
                              ...p.careGuide,
                              guides: p.careGuide.guides.map((g, i) =>
                                i === gIdx
                                  ? { ...g, icon: e.target.value as CareGuideIconKey }
                                  : g
                              ),
                            },
                          }))
                        }
                        className="px-2.5 py-1.5 rounded bg-white border border-[#232723]/15 text-xs"
                      >
                        {CARE_ICONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          patchDraft((p) => ({
                            ...p,
                            careGuide: {
                              ...p.careGuide,
                              guides: p.careGuide.guides.filter((_, i) => i !== gIdx),
                            },
                          }))
                        }
                        className="text-[#C47B59] p-1"
                        aria-label="Delete care card"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={guide.title}
                      onChange={(e) =>
                        patchDraft((p) => ({
                          ...p,
                          careGuide: {
                            ...p.careGuide,
                            guides: p.careGuide.guides.map((g, i) =>
                              i === gIdx ? { ...g, title: e.target.value } : g
                            ),
                          },
                        }))
                      }
                      className="w-full px-3 py-2 rounded bg-white border border-[#232723]/15 text-sm font-semibold"
                    />
                    <textarea
                      rows={2}
                      value={guide.summary}
                      onChange={(e) =>
                        patchDraft((p) => ({
                          ...p,
                          careGuide: {
                            ...p.careGuide,
                            guides: p.careGuide.guides.map((g, i) =>
                              i === gIdx ? { ...g, summary: e.target.value } : g
                            ),
                          },
                        }))
                      }
                      className="w-full px-3 py-1.5 rounded bg-white border border-[#232723]/15 text-xs"
                    />
                    <div>
                      <label className="block text-[11px] font-medium text-[#5E665E] mb-1">
                        Bullet Tips (one per line)
                      </label>
                      <textarea
                        rows={3}
                        value={guide.tips.join('\n')}
                        onChange={(e) =>
                          patchDraft((p) => ({
                            ...p,
                            careGuide: {
                              ...p.careGuide,
                              guides: p.careGuide.guides.map((g, i) =>
                                i === gIdx
                                  ? {
                                      ...g,
                                      tips: e.target.value.split('\n').slice(0, 6),
                                    }
                                  : g
                              ),
                            },
                          }))
                        }
                        className="w-full px-3 py-1.5 rounded bg-white border border-[#232723]/15 text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: LEGAL POLICIES (PRIVACY, TERMS, SHIPPING) */}
      {subTab === 'policies' && (
        <div className="bg-white rounded-xl border border-[#232723]/10 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#232723]/10 pb-4">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'privacy', label: 'Privacy Policy' },
                  { id: 'terms', label: 'Terms & Conditions' },
                  { id: 'shipping', label: 'Shipping & Returns' },
                ] as { id: PolicyKey; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPolicyKey(item.id)}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    policyKey === item.id
                      ? 'bg-[#1E3F2E] text-[#FAF8F4]'
                      : 'bg-[#EFECE4] text-[#232723] hover:bg-[#E4DDD0]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'info', topic: policyKey })}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3F2E] hover:underline whitespace-nowrap"
            >
              <span>Preview Live Page</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>Eyebrow</label>
              <input
                type="text"
                value={activePolicy.eyebrow}
                onChange={(e) =>
                  updateActivePolicy((prev) => ({ ...prev, eyebrow: e.target.value }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Page Title</label>
              <input
                type="text"
                value={activePolicy.title}
                onChange={(e) => updateActivePolicy((prev) => ({ ...prev, title: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Last Updated Label</label>
              <input
                type="text"
                value={activePolicy.lastUpdated}
                onChange={(e) =>
                  updateActivePolicy((prev) => ({ ...prev, lastUpdated: e.target.value }))
                }
                placeholder="Updated December 2026"
                className={inputClass}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#232723]">
                Policy Sections / Clauses ({activePolicy.sections.length}/15)
              </p>
              {activePolicy.sections.length < 15 && (
                <button
                  type="button"
                  onClick={() =>
                    updateActivePolicy((prev) => ({
                      ...prev,
                      sections: [
                        ...prev.sections,
                        { heading: 'New Policy Section', body: 'Write policy details here...' },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Clause</span>
                </button>
              )}
            </div>

            {activePolicy.sections.map((sec, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-[#FAF8F4] border border-[#232723]/10 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#5E665E] tabular-nums">
                    Clause {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        updateActivePolicy((prev) => {
                          const next = [...prev.sections];
                          [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                          return { ...prev, sections: next };
                        })
                      }
                      className="p-1.5 rounded bg-white border border-[#232723]/12 text-[#232723] disabled:opacity-40"
                      aria-label="Move clause up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === activePolicy.sections.length - 1}
                      onClick={() =>
                        updateActivePolicy((prev) => {
                          const next = [...prev.sections];
                          [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                          return { ...prev, sections: next };
                        })
                      }
                      className="p-1.5 rounded bg-white border border-[#232723]/12 text-[#232723] disabled:opacity-40"
                      aria-label="Move clause down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateActivePolicy((prev) => ({
                          ...prev,
                          sections: prev.sections.filter((_, i) => i !== idx),
                        }))
                      }
                      className="p-1.5 rounded bg-white border border-[#232723]/12 text-[#C47B59]"
                      aria-label="Delete clause"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={sec.heading}
                  onChange={(e) =>
                    updateActivePolicy((prev) => ({
                      ...prev,
                      sections: prev.sections.map((s, i) =>
                        i === idx ? { ...s, heading: e.target.value } : s
                      ),
                    }))
                  }
                  placeholder="Section Heading"
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#232723]/15 text-sm font-semibold"
                />
                <textarea
                  rows={3}
                  value={sec.body}
                  onChange={(e) =>
                    updateActivePolicy((prev) => ({
                      ...prev,
                      sections: prev.sections.map((s, i) =>
                        i === idx ? { ...s, body: e.target.value } : s
                      ),
                    }))
                  }
                  placeholder="Policy explanation..."
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#232723]/15 text-sm"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 5: FOOTER CUSTOMIZER */}
      {subTab === 'footer' && (
        <div className="bg-white rounded-xl border border-[#232723]/10 p-6 space-y-5">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#232723]">
              Footer Content &amp; Copyright
            </h2>
            <p className="text-xs text-[#5E665E] mt-1">
              Contact details (phone, email, address, hours) and Social Links shown in the footer are controlled from the “Brand, Contact &amp; WhatsApp” tab.
            </p>
          </div>

          <div>
            <label className={labelClass}>Footer Brand Bio Paragraph</label>
            <textarea
              rows={3}
              value={draft.footer.bio}
              onChange={(e) =>
                patchDraft((p) => ({ ...p, footer: { ...p.footer, bio: e.target.value } }))
              }
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Shop Column Heading</label>
              <input
                type="text"
                value={draft.footer.shopHeading}
                onChange={(e) =>
                  patchDraft((p) => ({
                    ...p,
                    footer: { ...p.footer, shopHeading: e.target.value },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Studio &amp; Policies Column Heading</label>
              <input
                type="text"
                value={draft.footer.studioHeading}
                onChange={(e) =>
                  patchDraft((p) => ({
                    ...p,
                    footer: { ...p.footer, studioHeading: e.target.value },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Newsletter Column Heading</label>
              <input
                type="text"
                value={draft.footer.dispatchHeading}
                onChange={(e) =>
                  patchDraft((p) => ({
                    ...p,
                    footer: { ...p.footer, dispatchHeading: e.target.value },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Newsletter Button Text</label>
              <input
                type="text"
                value={draft.footer.dispatchButton}
                onChange={(e) =>
                  patchDraft((p) => ({
                    ...p,
                    footer: { ...p.footer, dispatchButton: e.target.value },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Newsletter Column Description</label>
              <input
                type="text"
                value={draft.footer.dispatchDescription}
                onChange={(e) =>
                  patchDraft((p) => ({
                    ...p,
                    footer: { ...p.footer, dispatchDescription: e.target.value },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Email Input Placeholder</label>
              <input
                type="text"
                value={draft.footer.dispatchPlaceholder}
                onChange={(e) =>
                  patchDraft((p) => ({
                    ...p,
                    footer: { ...p.footer, dispatchPlaceholder: e.target.value },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Bottom Guarantee Link Text</label>
              <input
                type="text"
                value={draft.footer.guaranteeText}
                onChange={(e) =>
                  patchDraft((p) => ({
                    ...p,
                    footer: { ...p.footer, guaranteeText: e.target.value },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Bottom Copyright Line</label>
              <input
                type="text"
                value={draft.footer.copyrightText}
                onChange={(e) =>
                  patchDraft((p) => ({
                    ...p,
                    footer: { ...p.footer, copyrightText: e.target.value },
                  }))
                }
                className={inputClass}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
