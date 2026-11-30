'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';
import { X, Star, ShoppingBag, Truck, ShieldCheck, Heart, Check, ArrowRight } from 'lucide-react';

export default function QuickViewModal() {
  const {
    quickViewProduct,
    setQuickViewProduct,
    formatPrice,
    addToCart,
    toggleWishlist,
    isWishlisted,
  } = useStore();

  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [added, setAdded] = useState<boolean>(false);
  const [activeImage, setActiveImage] = useState<string>('');

  useEffect(() => {
    if (quickViewProduct) {
      setSelectedSize(
        quickViewProduct.sizes && quickViewProduct.sizes.length > 0
          ? quickViewProduct.sizes[0]
          : 'Standard'
      );
      setActiveImage(quickViewProduct.image);
      setQuantity(1);
      setAdded(false);
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const handleAddToCart = () => {
    addToCart(quickViewProduct, selectedSize, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const wishlisted = isWishlisted(quickViewProduct.id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity duration-300"
      data-purpose="quick-view-dialog"
      role="dialog"
      aria-modal="true"
      aria-label={quickViewProduct.title}
      onClick={() => setQuickViewProduct(null)}
    >
      <div
        className="bg-white max-w-3xl w-full rounded-sm shadow-2xl overflow-hidden relative flex flex-col md:flex-row max-h-[90vh] animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={() => setQuickViewProduct(null)}
          className="absolute top-3 right-3 p-1.5 text-gray-500 hover:text-black bg-white/90 hover:bg-white rounded-full z-20 shadow-xs transition"
          aria-label="Close Quick View"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Product Media Gallery */}
        <div className="w-full md:w-1/2 bg-gray-50 flex flex-col">
          <div className="relative aspect-[3/4] w-full overflow-hidden">
            <img
              src={activeImage || quickViewProduct.image}
              alt={quickViewProduct.title}
              className="w-full h-full object-cover object-top"
            />
            {quickViewProduct.discount && (
              <span className="absolute top-3 left-3 bg-[#e00078] text-white text-xs font-black px-2 py-0.5 rounded shadow">
                {quickViewProduct.discount}
              </span>
            )}
          </div>

          {/* Thumbnails if secondary image exists */}
          {quickViewProduct.secondaryImage && (
            <div className="flex gap-2 p-3 bg-white border-t border-gray-100">
              <button
                onClick={() => setActiveImage(quickViewProduct.image)}
                className={`w-14 h-16 rounded overflow-hidden border-2 transition ${
                  activeImage === quickViewProduct.image
                    ? 'border-[#e00078]'
                    : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img
                  src={quickViewProduct.image}
                  alt="Front View"
                  className="w-full h-full object-cover"
                />
              </button>
              <button
                onClick={() => setActiveImage(quickViewProduct.secondaryImage!)}
                className={`w-14 h-16 rounded overflow-hidden border-2 transition ${
                  activeImage === quickViewProduct.secondaryImage
                    ? 'border-[#e00078]'
                    : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img
                  src={quickViewProduct.secondaryImage}
                  alt="Back / Detail View"
                  className="w-full h-full object-cover"
                />
              </button>
            </div>
          )}
        </div>

        {/* Product Details & Actions */}
        <div className="w-full md:w-1/2 p-6 flex flex-col justify-between overflow-y-auto">
          <div className="space-y-4">
            {/* Brand */}
            <div>
              <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                {quickViewProduct.brand}
              </span>
              <h2 className="text-lg font-bold text-gray-900 mt-1 leading-snug">
                {quickViewProduct.title}
              </h2>
            </div>

            {/* Rating */}
            <div className="flex items-center gap-2">
              <div className="flex text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < Math.floor(quickViewProduct.rating || 5)
                        ? 'fill-amber-400'
                        : 'text-gray-300'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs text-gray-500 font-semibold">
                {quickViewProduct.rating || 4.9} ({quickViewProduct.reviewsCount || 42} reviews)
              </span>
            </div>

            {/* Price */}
            <div className="flex items-baseline gap-3 pt-2 border-t border-gray-100">
              <span className="text-2xl font-black text-[#e00078]">
                {formatPrice(quickViewProduct.priceUSD)}
              </span>
              {quickViewProduct.originalPriceUSD && (
                <span className="text-sm text-gray-400 line-through">
                  {formatPrice(quickViewProduct.originalPriceUSD)}
                </span>
              )}
            </div>

            {/* Description */}
            <p className="text-xs text-gray-600 leading-relaxed">
              {quickViewProduct.description ||
                'Authentic designer luxury apparel crafted with premium materials and high attention to detail.'}
            </p>

            {/* Fabric & Specs */}
            {quickViewProduct.fabric && (
              <div className="text-xs text-gray-500 bg-gray-50 p-2.5 rounded border border-gray-100">
                <span className="font-semibold text-gray-700">Fabric:</span>{' '}
                {quickViewProduct.fabric}
                {quickViewProduct.color && (
                  <>
                    <span className="mx-2 text-gray-300">|</span>
                    <span className="font-semibold text-gray-700">Color:</span>{' '}
                    {quickViewProduct.color}
                  </>
                )}
              </div>
            )}

            {/* Size Selector */}
            {quickViewProduct.sizes && quickViewProduct.sizes.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                  Select Size: <span className="text-[#e00078]">{selectedSize}</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {quickViewProduct.sizes.map((size) => (
                    <button
                      key={size}
                      onClick={() => setSelectedSize(size)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded border transition ${
                        selectedSize === size
                          ? 'border-[#e00078] bg-[#e00078] text-white shadow-xs'
                          : 'border-gray-300 text-gray-700 hover:border-gray-500 bg-white'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="flex items-center gap-4">
              <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                Quantity:
              </span>
              <div className="flex items-center border border-gray-300 rounded overflow-hidden">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-bold transition"
                >
                  -
                </button>
                <span className="px-4 py-1 text-xs font-bold text-gray-900 bg-white">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-bold transition"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-6 pt-4 border-t border-gray-100 space-y-3">
            <div className="flex gap-2">
              <button
                onClick={handleAddToCart}
                className="flex-1 bg-[#e00078] hover:bg-[#b31265] text-white text-xs font-bold py-3 px-4 rounded shadow-md flex items-center justify-center gap-2 transition uppercase tracking-wider"
              >
                {added ? (
                  <>
                    <Check className="w-4 h-4 text-white" />
                    Added to Bag!
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    Add to Bag
                  </>
                )}
              </button>

              <button
                onClick={() => toggleWishlist(quickViewProduct)}
                className={`p-3 rounded border transition ${
                  wishlisted
                    ? 'border-[#e00078] bg-pink-50 text-[#e00078]'
                    : 'border-gray-300 text-gray-600 hover:text-[#e00078] hover:border-gray-400 bg-white'
                }`}
                aria-label="Wishlist"
              >
                <Heart className={`w-4 h-4 ${wishlisted ? 'fill-[#e00078]' : ''}`} />
              </button>
            </div>

            {/* Reassurance notes & Full Details Link */}
            <div className="flex items-center justify-between text-[11px] text-gray-500 pt-1">
              <span className="flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-emerald-600" />
                DHL Express Dispatch
              </span>
              <Link
                href={`/products/${
                  quickViewProduct.slug ||
                  `${quickViewProduct.id}-${quickViewProduct.title}`
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/^-+|-+$/g, '')
                    .slice(0, 180)
                }`}
                onClick={() => setQuickViewProduct(null)}
                className="flex items-center gap-1 font-bold text-[#e00078] hover:underline"
              >
                Full Details &amp; 5-Photo Gallery
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
