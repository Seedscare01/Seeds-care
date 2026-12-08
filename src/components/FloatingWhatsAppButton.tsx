import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const FloatingWhatsAppButton: React.FC = () => {
  const { siteContent, route } = useStore();
  const { enabled, phone, label, message } = siteContent.whatsapp;

  const digits = (phone || '').replace(/\D/g, '');
  if (!enabled || digits.length < 7 || route.page === 'admin' || route.page === 'checkout') {
    return null;
  }

  const href = `https://wa.me/${digits}?text=${encodeURIComponent(
    message || `Hi ${siteContent.brand.name}! I have a question about your plants.`
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label || 'Chat on WhatsApp'}
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 h-12 px-4 rounded-full bg-[#1E3F2E] text-[#FAF8F4] shadow-[0_10px_28px_rgba(30,63,46,0.28)] border border-[#FAF8F4]/15 hover:bg-[#173224] hover:-translate-y-0.5 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3F2E] focus-visible:ring-offset-2"
    >
      <MessageCircle className="w-4 h-4 shrink-0" />
      <span className="text-xs font-semibold tracking-wide whitespace-nowrap hidden sm:inline">
        {label || 'Chat on WhatsApp'}
      </span>
    </a>
  );
};
