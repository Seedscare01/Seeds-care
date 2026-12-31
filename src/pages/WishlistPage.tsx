import React from 'react';
import { Heart } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';

export const WishlistPage: React.FC = () => {
  const { wishlistIds, products, navigate } = useStore();
  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <div className="pb-8 border-b border-[#282C28]/10">
        <p className="text-xs font-medium tracking-widest uppercase text-[#5C645C] mb-1">
          Saved Collection
        </p>
        <h1 className="font-display text-4xl font-semibold text-[#282C28]">
          Your Wishlist ({savedProducts.length})
        </h1>
      </div>

      {savedProducts.length === 0 ? (
        <div className="py-20 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-[#EFECE4] text-[#C47B59] flex items-center justify-center mx-auto">
            <Heart className="w-6 h-6" />
          </div>
          <h2 className="font-display text-3xl font-semibold text-[#282C28]">
            No saved plants or pots yet
          </h2>
          <p className="text-sm text-[#5C645C] max-w-md mx-auto">
            Tap the heart icon on any plant or planter to build your room-by-room wishlist.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'shop' })}
            className="px-6 py-3 rounded-lg bg-[#244B37] text-[#F7F5EF] text-sm font-semibold"
          >
            Explore Catalog
          </button>
        </div>
      ) : (
        <div className="pt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {savedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
};
