'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '@/context/StoreContext';
import { ALL_PRODUCTS } from '@/data/products';
import { Search, X, Star, ArrowRight } from 'lucide-react';

export default function SearchModal() {
  const { isSearchOpen, setIsSearchOpen, formatPrice, setQuickViewProduct } = useStore();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isSearchOpen]);

  if (!isSearchOpen) return null;

  const filtered = query.trim()
    ? ALL_PRODUCTS.filter((p) =>
        `${p.title} ${p.brand} ${p.fabric || ''} ${p.category}`
          .toLowerCase()
          .includes(query.toLowerCase())
      )
    : [];

  const TRENDING_SEARCHES = ['Eid 2026', 'Maria.B', 'Asim Jofa', 'Suffuse', 'Lawn 3 Piece', 'Velvet', 'Kurta'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 bg-black/60 backdrop-blur-sm transition-opacity duration-300"
      role="dialog"
      aria-modal="true"
      aria-label="Search Products"
      onClick={() => setIsSearchOpen(false)}
    >
      <div
        className="bg-white max-w-2xl w-full rounded-lg shadow-2xl overflow-hidden animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="p-4 border-b border-gray-100 flex items-center gap-3">
          <Search className="w-5 h-5 text-gray-400" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search by designer, dress name, fabric, or color..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 text-sm text-gray-900 placeholder-gray-400 border-none focus:ring-0 focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-gray-400 hover:text-black rounded"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => setIsSearchOpen(false)}
            className="text-xs font-semibold text-gray-500 hover:text-black px-2 py-1"
          >
            ESC
          </button>
        </div>

        {/* Content Area */}
        <div className="max-h-[60vh] overflow-y-auto p-4">
          {query.trim() === '' ? (
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2.5">
                Trending Searches
              </p>
              <div className="flex flex-wrap gap-2">
                {TRENDING_SEARCHES.map((term) => (
                  <button
                    key={term}
                    onClick={() => setQuery(term)}
                    className="text-xs bg-gray-100 hover:bg-pink-50 hover:text-[#e00078] text-gray-700 font-medium px-3 py-1.5 rounded-full transition"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-sm font-semibold text-gray-800">
                No matching designer items found for "{query}"
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Try searching for Maria B, Asim Jofa, Lawn, or Silk
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                Found {filtered.length} products
              </p>
              {filtered.map((product) => (
                <button
                  type="button"
                  key={product.id}
                  onClick={() => {
                    setIsSearchOpen(false);
                    setQuickViewProduct(product);
                  }}
                  className="w-full text-left py-3 flex items-center justify-between gap-3 hover:bg-gray-50 px-2 rounded cursor-pointer transition"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={product.image}
                      alt={product.title}
                      className="w-12 h-14 object-cover object-top rounded border border-gray-100"
                    />
                    <div>
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                        {product.brand}
                      </span>
                      <h4 className="text-xs font-semibold text-gray-900 line-clamp-1">
                        {product.title}
                      </h4>
                      <span className="text-xs font-bold text-[#e00078]">
                        {formatPrice(product.priceUSD)}
                      </span>
                    </div>
                  </div>

                  <ArrowRight className="w-4 h-4 text-gray-400" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
