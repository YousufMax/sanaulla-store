'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Product } from '@/types';
import { useStore } from '@/context/StoreContext';
import { Heart, Eye, ShoppingCart, Star, Scale } from 'lucide-react';

interface ProductCardProps {
  product: Product;
  className?: string;
}

const FALLBACK_IMAGE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAWZ7ZHoqdNxHZeHfNZ50bNT8-6Td7A88anUPEij3W8PfkayBk5yeJOpPm0T8ITIruz7HWHTeSvOKwDEY60RlLHvWQOCkNr3CVVA1XDTBk7tFidszS-Y0h7D6ufR_oXo0sZH1VSgaqAU8XeRRZUTDSxdxwf00GiYv0-pOeGfA3xPWjuLW2D8aFovl6vgfizeLQP8XjRjgmVyjBOG-3HY3CVOQllXH4CtWo9IAtOmvQ';

export default function ProductCard({ product, className = '' }: ProductCardProps) {
  const {
    formatPrice,
    addToCart,
    toggleWishlist,
    isWishlisted,
    setQuickViewProduct,
    toggleCompare,
    isCompared,
  } = useStore();

  const [imgSrc, setImgSrc] = useState(product.image);
  const wishlisted = isWishlisted(product.id);
  const compared = isCompared(product.id);
  const fallbackSlug = `${product.id}-${product.title}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180);
  const productHref = `/products/${product.slug || fallbackSlug}`;

  return (
    <article
      className={`group relative flex flex-col bg-white rounded-sm overflow-hidden transition-all duration-300 hover:shadow-lg border border-transparent hover:border-gray-100 product-card-gsap ${className}`}
      data-purpose="product-card"
    >
      {/* Image Container with Badges & Action Overlays */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-gray-50">
        <Link href={productHref} className="block w-full h-full">
          <img
            src={imgSrc}
            alt={product.title}
            onError={() => {
              if (imgSrc !== FALLBACK_IMAGE) setImgSrc(FALLBACK_IMAGE);
            }}
            className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500 ease-out will-change-transform"
            loading="lazy"
          />
        </Link>

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 z-10 pointer-events-none">
          {product.discount && (
            <span className="bg-[#e00078] text-white text-[10px] font-black px-2 py-0.5 rounded-sm shadow-sm uppercase tracking-wider">
              {product.discount}
            </span>
          )}
          {product.isBestseller && (
            <span className="bg-[#dca626] text-black text-[9px] font-extrabold px-1.5 py-0.5 rounded-sm shadow-sm uppercase tracking-wider">
              BESTSELLER
            </span>
          )}
          {product.isNew && !product.discount && (
            <span className="bg-black text-white text-[9px] font-bold px-1.5 py-0.5 rounded-sm shadow-sm uppercase tracking-wider">
              NEW
            </span>
          )}
        </div>

        {/* Top Right Action Buttons (Wishlist + Compare) */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5 z-10">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(product);
            }}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className="p-2 rounded-full bg-white/90 hover:bg-white text-gray-700 shadow-sm transition transform hover:scale-110 active:scale-90"
          >
            <Heart
              className={`w-4 h-4 transition-colors ${
                wishlisted
                  ? 'fill-[#e00078] text-[#e00078]'
                  : 'text-gray-600 hover:text-[#e00078]'
              }`}
            />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleCompare(product);
            }}
            aria-label={compared ? 'Remove from compare' : 'Compare product'}
            title="Compare product"
            className={`p-2 rounded-full shadow-sm transition transform hover:scale-110 active:scale-90 ${
              compared
                ? 'bg-[#e00078] text-white'
                : 'bg-white/90 hover:bg-white text-gray-600 hover:text-[#e00078]'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Slide-up Quick Action Overlay on Desktop Hover */}
        <div className="absolute inset-x-2 bottom-2 flex gap-1.5 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300 z-10">
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            className="flex-1 bg-white/95 hover:bg-white text-gray-800 text-[11px] font-bold py-2 px-2 rounded shadow-md flex items-center justify-center gap-1.5 transition uppercase tracking-wider border border-gray-100"
          >
            <Eye className="w-3.5 h-3.5 text-[#e00078]" />
            Quick View
          </button>
          <button
            type="button"
            onClick={() => addToCart(product)}
            className="bg-[#e00078] hover:bg-[#b31265] text-white p-2 rounded shadow-md flex items-center justify-center transition"
            aria-label="Add to cart"
          >
            <ShoppingCart className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Card Details Body */}
      <div className="p-3.5 flex flex-col flex-1 justify-between">
        <div>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">
            {product.brand}
          </p>

          <h3 className="text-xs sm:text-[13px] font-medium text-gray-900 line-clamp-2 leading-snug">
            <Link
              href={productHref}
              className="hover:text-[#e00078] transition-colors"
              title={product.title}
            >
              {product.title}
            </Link>
          </h3>
        </div>

        {/* Price & Real Rating (only shown if real reviews exist) */}
        <div className="mt-2.5 pt-2 border-t border-gray-50 flex items-baseline justify-between">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-bold text-[#e00078]">
              {formatPrice(product.priceUSD)}
            </span>
            {product.originalPriceUSD && (
              <span className="text-xs text-gray-400 line-through">
                {formatPrice(product.originalPriceUSD)}
              </span>
            )}
          </div>

          {product.reviewsCount !== undefined && product.reviewsCount > 0 && product.rating ? (
            <div className="flex items-center text-[10px] text-gray-500 font-medium">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400 mr-0.5" />
              <span>{product.rating.toFixed(1)}</span>
              <span className="text-gray-400 ml-0.5">({product.reviewsCount})</span>
            </div>
          ) : (
            <span className="text-[10px] text-emerald-600 font-semibold">
              {product.inStock === false ? 'Out of Stock' : 'In Stock'}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
