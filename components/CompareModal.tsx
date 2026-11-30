'use client';

import React from 'react';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';
import { Scale, X, Trash2, ShoppingBag } from 'lucide-react';

export default function CompareModal() {
  const {
    compareList,
    toggleCompare,
    isCompareOpen,
    setIsCompareOpen,
    formatPrice,
    addToCart,
  } = useStore();

  if (compareList.length === 0) return null;

  return (
    <>
      {/* Floating Compare Bar at bottom-center when products are queued */}
      {!isCompareOpen && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-gray-900 text-white px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-3 text-xs border border-gray-700 animate-slide-up">
          <Scale className="w-4 h-4 text-[#dca626]" />
          <span className="font-semibold">
            {compareList.length} item{compareList.length > 1 ? 's' : ''} to compare
          </span>
          <button
            type="button"
            onClick={() => setIsCompareOpen(true)}
            className="bg-[#e00078] hover:bg-[#b31265] text-white font-bold px-3 py-1 rounded-full transition"
          >
            Compare Now
          </button>
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      {isCompareOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Compare Products"
          onClick={() => setIsCompareOpen(false)}
        >
          <div
            className="bg-white max-w-4xl w-full rounded-lg shadow-2xl overflow-hidden max-h-[85vh] flex flex-col animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-[#e00078]" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900">
                  Product Comparison ({compareList.length}/3)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCompareOpen(false)}
                className="p-1.5 text-gray-500 hover:text-black rounded-full"
                aria-label="Close comparison"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-x-auto p-6">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr>
                    <th className="w-32 py-2 text-gray-400 uppercase tracking-wider font-bold align-top">
                      Product
                    </th>
                    {compareList.map((p) => (
                      <th key={p.id} className="p-3 border border-gray-100 align-top min-w-[200px]">
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => toggleCompare(p)}
                            className="absolute top-1 right-1 p-1 bg-white/90 rounded-full text-gray-400 hover:text-red-500 shadow-sm"
                            aria-label="Remove from compare"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <img
                            src={p.image}
                            alt={p.title}
                            className="w-full aspect-[3/4] object-cover object-top rounded mb-2"
                          />
                          <Link
                            href={`/products/${p.slug || p.id}`}
                            onClick={() => setIsCompareOpen(false)}
                            className="font-bold text-gray-900 hover:text-[#e00078] line-clamp-2"
                          >
                            {p.title}
                          </Link>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  <tr>
                    <td className="py-3 font-bold text-gray-500 uppercase">Brand</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="p-3 border border-gray-100 font-semibold">
                        {p.brand}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 font-bold text-gray-500 uppercase">Price</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="p-3 border border-gray-100">
                        <span className="text-sm font-black text-[#e00078]">
                          {formatPrice(p.priceUSD)}
                        </span>
                        {p.originalPriceUSD && (
                          <span className="ml-2 text-gray-400 line-through">
                            {formatPrice(p.originalPriceUSD)}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 font-bold text-gray-500 uppercase">Fabric</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="p-3 border border-gray-100">
                        {p.fabric || 'Designer Blend'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 font-bold text-gray-500 uppercase">Color</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="p-3 border border-gray-100">
                        {p.color || 'Multi'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 font-bold text-gray-500 uppercase">Sizes</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="p-3 border border-gray-100">
                        {p.sizes?.join(', ') || 'Standard'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 font-bold text-gray-500 uppercase">Action</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="p-3 border border-gray-100">
                        <button
                          type="button"
                          onClick={() => {
                            addToCart(p);
                            setIsCompareOpen(false);
                          }}
                          className="w-full bg-[#e00078] hover:bg-[#b31265] text-white font-bold py-2 px-3 rounded flex items-center justify-center gap-1.5 transition"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          Add to Bag
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
