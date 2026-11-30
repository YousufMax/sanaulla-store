'use client';

import React from 'react';
import { useStore } from '@/context/StoreContext';
import { X, Heart, Trash2, ShoppingBag } from 'lucide-react';

export default function WishlistDrawer() {
  const {
    isWishlistOpen,
    setIsWishlistOpen,
    wishlist,
    toggleWishlist,
    addToCart,
    formatPrice,
  } = useStore();

  if (!isWishlistOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Wishlist">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300"
        onClick={() => setIsWishlistOpen(false)}
      />

      {/* Drawer */}
      <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10 animate-slide-left">
        {/* Header */}
        <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/60">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-[#e00078] fill-[#e00078]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900">
              My Wishlist ({wishlist.length})
            </h2>
          </div>
          <button
            onClick={() => setIsWishlistOpen(false)}
            className="p-1.5 text-gray-400 hover:text-black rounded-full hover:bg-gray-100 transition"
            aria-label="Close wishlist"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wishlist Items List */}
        <div className="flex-1 overflow-y-auto p-4 divide-y divide-gray-100">
          {wishlist.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-pink-50 flex items-center justify-center text-[#e00078]">
                <Heart className="w-8 h-8" />
              </div>
              <div>
                <p className="text-base font-bold text-gray-800">Your wishlist is empty</p>
                <p className="text-xs text-gray-500 mt-1">
                  Click the heart icon on any product to save your favorite designer outfits.
                </p>
              </div>
            </div>
          ) : (
            wishlist.map((product) => (
              <div key={product.id} className="py-4 flex gap-3.5 items-start">
                <div className="w-20 h-24 rounded bg-gray-50 overflow-hidden flex-shrink-0 border border-gray-100">
                  <img
                    src={product.image}
                    alt={product.title}
                    className="w-full h-full object-cover object-top"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">
                    {product.brand}
                  </span>
                  <h4 className="text-xs font-semibold text-gray-900 truncate">
                    {product.title}
                  </h4>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-xs font-bold text-[#e00078]">
                      {formatPrice(product.priceUSD)}
                    </span>
                    {product.originalPriceUSD && (
                      <span className="text-[11px] text-gray-400 line-through">
                        {formatPrice(product.originalPriceUSD)}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      onClick={() => addToCart(product)}
                      className="bg-[#e00078] hover:bg-[#b31265] text-white text-[11px] font-bold py-1.5 px-3 rounded flex items-center gap-1 transition"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Move to Bag
                    </button>
                    <button
                      onClick={() => toggleWishlist(product)}
                      className="p-1.5 text-gray-400 hover:text-red-500 rounded border border-gray-200 transition"
                      aria-label="Remove from wishlist"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
