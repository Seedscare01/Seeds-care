import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const AuthModal: React.FC = () => {
  const { isAuthModalOpen, setIsAuthModalOpen, signInWithGoogle } = useStore();
  const [loading, setLoading] = useState(false);

  if (!isAuthModalOpen) return null;

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      await signInWithGoogle();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#282C28]/50 backdrop-blur-[2px]"
        onClick={() => setIsAuthModalOpen(false)}
      />
      <div
        className="relative w-full max-w-md bg-[#F7F5EF] rounded-2xl border border-[#282C28]/10 shadow-2xl p-6 sm:p-8"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
      >
        <button
          type="button"
          onClick={() => setIsAuthModalOpen(false)}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 w-9 h-9 rounded-lg flex items-center justify-center text-[#5C645C] hover:bg-[#EFECE4] hover:text-[#282C28]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-2 mb-6">
          <p className="text-xs font-medium tracking-widest uppercase text-[#244B37]">
            Seeds Care Account
          </p>
          <h2 id="auth-modal-title" className="font-display text-3xl font-semibold text-[#282C28]">
            Sign in or register
          </h2>
          <p className="text-sm text-[#5C645C] leading-relaxed">
            Sync your bag and wishlist across devices, manage saved addresses, and track plant deliveries. New customers are registered automatically on first sign-in.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl bg-white border border-[#282C28]/15 text-sm font-semibold text-[#282C28] hover:border-[#244B37] hover:bg-[#EFECE4]/50 transition-colors shadow-sm disabled:opacity-60"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span>{loading ? 'Connecting...' : 'Continue with Google'}</span>
        </button>

        <div className="mt-6 pt-5 border-t border-[#282C28]/10 flex items-start gap-2.5 text-xs text-[#5C645C]">
          <ShieldCheck className="w-4 h-4 text-[#244B37] shrink-0 mt-0.5" />
          <p>
            Protected by Firebase Authentication. Verified email sign-in secures your order history and saved delivery addresses.
          </p>
        </div>
      </div>
    </div>
  );
};
