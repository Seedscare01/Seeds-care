import React from 'react';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Product } from '../types/store';
import { BotanicalImage } from './BotanicalImage';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { navigate, addToCart, wishlistIds, toggleWishlist, inventoryMap } = useStore();
  const isSaved = wishlistIds.includes(product.id);
  const stockCount = inventoryMap[product.id]?.stockCount ?? product.stockCount;
  const available = product.inStock && stockCount > 0;
  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  return (
    <article className="group flex flex-col bg-white rounded-xl border border-[#282C28]/8 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(36,75,55,0.08)]">
      <div className="relative bg-[#EFECE4] overflow-hidden">
        <button
          type="button"
          onClick={() => navigate({ page: 'product', slug: product.slug })}
          className="block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#244B37]"
          aria-label={`View ${product.name}`}
        >
          <BotanicalImage
            src={product.images[0]}
            alt={product.name}
            aspectClass="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center text-[#282C28] hover:text-[#C47B59] transition-colors shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#244B37]"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${isSaved ? 'fill-[#C47B59] text-[#C47B59]' : ''}`}
          />
        </button>
      </div>

      <div className="flex flex-col flex-1 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#5C645C] mb-1.5">
          <span className="truncate">{product.category}</span>
          {product.badge ? (
            <span className="text-[11px] font-medium tracking-wider uppercase text-[#244B37] shrink-0">
              {product.badge}
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => navigate({ page: 'product', slug: product.slug })}
          className="text-left focus:outline-none focus-visible:underline"
        >
          <h3 className="font-sans text-[16px] font-semibold text-[#282C28] leading-snug line-clamp-1 group-hover:text-[#244B37] transition-colors">
            {product.name}
          </h3>
        </button>

        <div className="flex items-center gap-1.5 mt-1.5 text-xs text-[#5C645C]">
          <Star className="w-3.5 h-3.5 fill-[#C47B59] text-[#C47B59]" />
          <span className="font-medium text-[#282C28] tabular-nums">{product.rating.toFixed(1)}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{product.reviewCount} reviews</span>
        </div>

        <div className="mt-auto pt-4 flex items-center justify-between gap-3 border-t border-[#282C28]/6">
          <div className="flex items-baseline gap-2">
            <span className="text-[15px] font-semibold text-[#282C28] tabular-nums">
              ₹{product.price.toLocaleString('en-IN')}
            </span>
            {product.originalPrice && product.originalPrice > product.price ? (
              <>
                <span className="text-xs text-[#5C645C] line-through tabular-nums">
                  ₹{product.originalPrice.toLocaleString('en-IN')}
                </span>
                <span className="text-xs font-medium text-[#244B37] tabular-nums">
                  {discountPct}% off
                </span>
              </>
            ) : null}
          </div>

          <button
            type="button"
            disabled={!available}
            onClick={() => addToCart(product, 1, true)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#244B37] ${
              available
                ? 'bg-[#244B37] text-[#F7F5EF] hover:bg-[#1B3A2A]'
                : 'bg-[#EFECE4] text-[#5C645C] cursor-not-allowed'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{available ? 'Add' : 'Sold Out'}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
