'use client';

import React, { useState } from 'react';
import { useStore } from '@/context/StoreContext';
import { X, Trash2, ShoppingBag, ArrowRight, ShieldCheck, Tag } from 'lucide-react';
import Link from 'next/link';

export default function CartDrawer() {
  const {
    isCartOpen,
    setIsCartOpen,
    cart,
    removeFromCart,
    updateQuantity,
    savedForLater,
    saveForLater,
    moveToBagFromSaved,
    cartTotalUSD,
    formatPrice,
    clearCart,
  } = useStore();

  const [promoCode, setPromoCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [promoMessage, setPromoMessage] = useState('');

  if (!isCartOpen) return null;

  const FREE_SHIPPING_THRESHOLD = 150; // USD
  const progressPercent = Math.min(100, Math.round((cartTotalUSD / FREE_SHIPPING_THRESHOLD) * 100));
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - cartTotalUSD);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = promoCode.trim().toUpperCase();
    if (cleanCode === 'BLESSED30' || cleanCode === 'EID2026') {
      setDiscountPercent(0.3);
      setPromoMessage('Promo code applied: 30% OFF!');
    } else if (cleanCode === 'FLAT15') {
      setDiscountPercent(0.15);
      setPromoMessage('Promo code applied: 15% OFF!');
    } else {
      setPromoMessage('Invalid coupon code. Try BLESSED30 or EID2026');
    }
  };

  const finalTotalUSD = cartTotalUSD * (1 - discountPercent);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300"
        onClick={() => setIsCartOpen(false)}
      />

      {/* Slide-over Drawer */}
      <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10 animate-slide-left">
        {/* Header */}
        <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/60">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#e00078]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900">
              Shopping Bag ({cart.reduce((sum, item) => sum + item.quantity, 0)})
            </h2>
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            className="p-1.5 text-gray-400 hover:text-black rounded-full hover:bg-gray-100 transition"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Progress Indicator */}
        <div className="p-3 bg-pink-50/50 border-b border-pink-100 text-xs">
          {remainingForFreeShipping > 0 ? (
            <p className="text-gray-700 font-medium">
              Add <span className="font-bold text-[#e00078]">{formatPrice(remainingForFreeShipping)}</span> more for{' '}
              <span className="font-bold text-gray-900">FREE Worldwide Dispatch!</span>
            </p>
          ) : (
            <p className="text-emerald-700 font-bold flex items-center gap-1">
              🎉 Congratulations! You have unlocked FREE Express Dispatch!
            </p>
          )}
          <div className="w-full bg-gray-200 h-1.5 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-[#e00078] h-full transition-all duration-500 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto p-4 divide-y divide-gray-100">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-pink-50 flex items-center justify-center text-[#e00078]">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <div>
                <p className="text-base font-bold text-gray-800">Your bag is empty</p>
                <p className="text-xs text-gray-500 mt-1">
                  Discover the latest Eid 2026 luxury collections & designer formals.
                </p>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                className="bg-[#e00078] text-white text-xs font-bold py-2.5 px-6 rounded uppercase tracking-wider hover:bg-[#b31265] transition"
              >
                Start Shopping
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={`${item.product.id}-${item.selectedSize}`}
                className="py-4 flex gap-3.5 items-start"
              >
                {/* Thumbnail */}
                <div className="w-20 h-24 rounded bg-gray-50 overflow-hidden flex-shrink-0 border border-gray-100">
                  <img
                    src={item.product.image}
                    alt={item.product.title}
                    className="w-full h-full object-cover object-top"
                  />
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">
                    {item.product.brand}
                  </span>
                  <h4 className="text-xs font-semibold text-gray-900 truncate">
                    {item.product.title}
                  </h4>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Size: <span className="font-semibold text-gray-800">{item.selectedSize}</span>
                  </p>

                  <div className="flex items-center justify-between mt-3">
                    {/* Quantity modifier */}
                    <div className="flex items-center border border-gray-200 rounded">
                      <button
                        onClick={() =>
                          updateQuantity(item.product.id, item.selectedSize, item.quantity - 1)
                        }
                        className="px-2 py-0.5 text-xs text-gray-600 hover:bg-gray-100"
                      >
                        -
                      </button>
                      <span className="px-2 text-xs font-bold text-gray-900">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() =>
                          updateQuantity(item.product.id, item.selectedSize, item.quantity + 1)
                        }
                        className="px-2 py-0.5 text-xs text-gray-600 hover:bg-gray-100"
                      >
                        +
                      </button>
                    </div>

                    {/* Price */}
                    <span className="text-xs font-bold text-[#e00078]">
                      {formatPrice(item.product.priceUSD * item.quantity)}
                    </span>
                  </div>
                </div>

                {/* Remove & Save for Later */}
                <div className="flex flex-col items-end gap-2">
                  <button
                    onClick={() => removeFromCart(item.product.id, item.selectedSize)}
                    className="text-gray-400 hover:text-red-500 p-1 transition"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => saveForLater(item.product.id, item.selectedSize)}
                    className="text-[10px] font-semibold text-gray-500 hover:text-[#e00078] underline whitespace-nowrap"
                  >
                    Save for later
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer with totals and checkout */}
        {cart.length > 0 && (
          <div className="p-4 border-t border-gray-200 bg-gray-50/80 space-y-3">
            {/* Promo Code Input */}
            <form onSubmit={handleApplyPromo} className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Promo Code (BLESSED30)"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  className="w-full text-xs pl-8 pr-3 py-2 border border-gray-300 rounded focus:border-[#e00078] focus:ring-0 uppercase font-medium"
                />
              </div>
              <button
                type="submit"
                className="bg-gray-900 text-white text-xs font-bold px-3 py-2 rounded hover:bg-black transition uppercase tracking-wider"
              >
                Apply
              </button>
            </form>

            {promoMessage && (
              <p
                className={`text-[11px] font-medium ${
                  discountPercent > 0 ? 'text-emerald-600' : 'text-red-500'
                }`}
              >
                {promoMessage}
              </p>
            )}

            {/* Subtotal & Discounts */}
            <div className="space-y-1.5 pt-2 border-t border-gray-200 text-xs">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>{formatPrice(cartTotalUSD)}</span>
              </div>
              {discountPercent > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Special Discount ({(discountPercent * 100).toFixed(0)}%)</span>
                  <span>-{formatPrice(cartTotalUSD * discountPercent)}</span>
                </div>
              )}
              <div className="flex justify-between text-gray-600">
                <span>Worldwide Dispatch</span>
                <span>
                  {remainingForFreeShipping === 0 ? (
                    <span className="text-emerald-600 font-bold uppercase">FREE</span>
                  ) : (
                    formatPrice(15)
                  )}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-200">
                <span>Estimated Total</span>
                <span className="text-[#e00078] font-black">
                  {formatPrice(finalTotalUSD + (remainingForFreeShipping === 0 ? 0 : 15))}
                </span>
              </div>
            </div>

            {/* Saved For Later Section */}
            {savedForLater.length > 0 && (
              <div className="mt-6 pt-4 border-t border-gray-200">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-3">
                  Saved for Later ({savedForLater.length})
                </h3>
                <div className="space-y-3">
                  {savedForLater.map((saved) => (
                    <div
                      key={`saved-${saved.product.id}-${saved.selectedSize}`}
                      className="flex items-center gap-3 bg-gray-50 p-2 rounded"
                    >
                      <img
                        src={saved.product.image}
                        alt={saved.product.title}
                        className="w-12 h-14 object-cover rounded"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-gray-800 truncate">
                          {saved.product.title}
                        </p>
                        <p className="text-[11px] text-[#e00078] font-bold">
                          {formatPrice(saved.product.priceUSD)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => moveToBagFromSaved(saved.product.id, saved.selectedSize)}
                        className="text-[10px] font-bold bg-black text-white px-2.5 py-1.5 rounded hover:bg-[#e00078] transition"
                      >
                        Move to Bag
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Checkout Button */}
            <Link
              href="/checkout"
              onClick={() => setIsCartOpen(false)}
              className="w-full bg-[#e00078] hover:bg-[#b31265] text-white text-xs font-bold py-3.5 rounded shadow-md flex items-center justify-center gap-2 transition uppercase tracking-wider"
            >
              <span>PROCEED TO CHECKOUT</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            {/* Secure Reassurance & Clear */}
            <div className="flex items-center justify-between text-[11px] text-gray-400 pt-1">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                256-Bit SSL Encrypted
              </span>
              <button
                onClick={clearCart}
                className="text-gray-400 hover:text-red-500 underline"
              >
                Clear Cart
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
