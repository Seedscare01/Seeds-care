import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useDebounce } from '../lib/useDebounce';
import { BotanicalImage } from './BotanicalImage';

export const SearchOverlay: React.FC = () => {
  const { isSearchOpen, setIsSearchOpen, products, categories, navigate } = useStore();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 180);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
    }
  }, [isSearchOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSearchOpen) setIsSearchOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSearchOpen, setIsSearchOpen]);

  const matches = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return products.slice(0, 4);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.plantType.toLowerCase().includes(q) ||
          p.potMaterial.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [debouncedQuery, products]);

  if (!isSearchOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearchOpen(false);
    navigate({ page: 'shop', query: query.trim() || undefined });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4">
      <div
        className="fixed inset-0 bg-[#282C28]/50 backdrop-blur-[2px]"
        onClick={() => setIsSearchOpen(false)}
      />
      <div className="relative w-full max-w-2xl bg-[#F7F5EF] rounded-2xl border border-[#282C28]/10 shadow-2xl overflow-hidden">
        <form onSubmit={handleSubmit} className="flex items-center gap-3 px-5 py-4 bg-white border-b border-[#282C28]/10">
          <Search className="w-5 h-5 text-[#244B37] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Monstera, terracotta pots, low-light plants..."
            className="flex-1 text-base text-[#282C28] placeholder:text-[#5C645C] bg-transparent focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            aria-label="Close search"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5C645C] hover:bg-[#EFECE4]"
          >
            <X className="w-4 h-4" />
          </button>
        </form>

        <div className="p-5 space-y-5 max-h-[70vh] overflow-y-auto">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5C645C] mb-2.5">
              Popular Collections
            </p>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setIsSearchOpen(false);
                    navigate({ page: 'shop', category: cat.name });
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#282C28]/10 text-xs font-medium text-[#282C28] hover:border-[#244B37] hover:text-[#244B37] transition-colors"
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5C645C]">
                {query.trim() ? 'Matching Specimens & Vessels' : 'Featured Recommendations'}
              </p>
              <button
                type="button"
                onClick={handleSubmit}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#244B37] hover:underline"
              >
                <span>View all in Shop</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {matches.length === 0 ? (
              <p className="text-sm text-[#5C645C] py-6 text-center">
                No plants or planters matched "{query}". Try searching "ceramic", "palm", or "low light".
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {matches.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setIsSearchOpen(false);
                      navigate({ page: 'product', slug: p.slug });
                    }}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-white border border-[#282C28]/8 hover:border-[#244B37]/40 text-left transition-colors"
                  >
                    <div className="w-16 h-12 rounded-lg overflow-hidden bg-[#EFECE4] shrink-0">
                      <BotanicalImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#282C28] truncate">{p.name}</p>
                      <p className="text-xs text-[#5C645C] tabular-nums">
                        {p.category} · ₹{p.price.toLocaleString('en-IN')}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
