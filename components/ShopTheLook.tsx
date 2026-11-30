'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Volume2, VolumeX } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import type { ShopTheLookItem } from '@/lib/banners';
import type { Product } from '@/types';

interface ShopTheLookProps {
  items?: ShopTheLookItem[];
  products: Product[];
  categories?: Array<{ id: string; name: string; slug: string }>;
}

export default function ShopTheLook({ items, products, categories }: ShopTheLookProps) {
  const { formatPrice } = useStore();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [mutedMap, setMutedMap] = useState<Record<string, boolean>>({});
  const [activeCat, setActiveCat] = useState<string>('all');

  const activeItems = (items ?? []).filter((item) => item.isActive !== false && item.videoUrl);
  if (activeItems.length === 0) return null;

  // Build category tabs from looks that have a categorySlug
  const usedCatSlugs = Array.from(
    new Set(activeItems.map((i) => i.categorySlug).filter((s) => s && s !== 'all'))
  );

  const visibleItems =
    activeCat === 'all'
      ? activeItems
      : activeItems.filter((i) => i.categorySlug === activeCat);

  const toggleMute = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setMutedMap((prev) => ({
      ...prev,
      [id]: !(prev[id] ?? true),
    }));
  };

  const scrollByCard = (dir: -1 | 1) => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({ left: dir * 280, behavior: 'smooth' });
  };

  return (
    <section
      className="py-10 sm:py-12 bg-white border-b border-gray-100"
      data-purpose="shop-the-look"
    >
      <div className="max-w-[1720px] mx-auto px-4 sm:px-6 relative">
        <div className="text-center mb-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 font-serif-heading">
            Shop The Look
          </h2>

          {usedCatSlugs.length > 1 && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setActiveCat('all')}
                className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider border transition ${
                  activeCat === 'all'
                    ? 'bg-[#18181b] text-white border-[#18181b]'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
                }`}
              >
                All Looks
              </button>
              {usedCatSlugs.map((slug) => {
                const catName =
                  categories?.find((c) => c.slug === slug)?.name || slug;
                return (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => setActiveCat(slug)}
                    className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider border transition ${
                      activeCat === slug
                        ? 'bg-[#e00078] text-white border-[#e00078]'
                        : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
                    }`}
                  >
                    {catName}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="relative">
          {/* Left Arrow */}
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            aria-label="Scroll Shop The Look left"
            className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/95 hover:bg-white text-gray-900 shadow-lg border border-gray-100 absolute left-2 top-1/2 -translate-y-1/2 z-20 transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Right Arrow */}
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            aria-label="Scroll Shop The Look right"
            className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/95 hover:bg-white text-gray-900 shadow-lg border border-gray-100 absolute right-2 top-1/2 -translate-y-1/2 z-20 transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Video Cards Strip */}
          <div
            ref={scrollRef}
            className="flex gap-4 overflow-x-auto no-scrollbar scroll-smooth pb-2"
          >
            {visibleItems.map((item, idx) => {
              const isMuted = mutedMap[item.id] ?? true;

              // Resolve linked product, or fallback to a real product from the look's category
              const catPool =
                item.categorySlug && item.categorySlug !== 'all'
                  ? products.filter((p) => p.category === item.categorySlug)
                  : products;
              const fallbackProduct =
                catPool.length > 0
                  ? catPool[idx % catPool.length]
                  : products[idx % Math.max(1, products.length)];
              const linkedProduct = item.productSlug
                ? products.find((p) => p.slug === item.productSlug) || fallbackProduct
                : fallbackProduct;

              const title = item.customTitle || linkedProduct?.title || 'Shop This Look';
              const thumb = item.customImage || linkedProduct?.image || '/brands/sanaulla.svg';
              const priceUSD = item.customPriceUSD ?? linkedProduct?.priceUSD ?? 0;
              const href = linkedProduct
                ? `/products/${linkedProduct.slug}`
                : item.categorySlug && item.categorySlug !== 'all'
                ? `/collections/${item.categorySlug}`
                : '/women';

              return (
                <div
                  key={item.id}
                  className="w-[215px] sm:w-[244px] aspect-[9/16] rounded-2xl overflow-hidden relative bg-zinc-900 flex-shrink-0 shadow-md group"
                >
                  <video
                    src={item.videoUrl}
                    autoPlay
                    loop
                    muted={isMuted}
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-cover"
                  />

                  {/* Top-Right Mute / Unmute Button */}
                  <button
                    type="button"
                    onClick={(e) => toggleMute(item.id, e)}
                    aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                    className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/55 hover:bg-black/75 text-white flex items-center justify-center backdrop-blur-xs transition z-10"
                  >
                    {isMuted ? (
                      <VolumeX className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>

                  {/* Bottom Product Pill */}
                  <Link
                    href={href}
                    className="absolute bottom-3 left-3 right-3 bg-white/95 hover:bg-white backdrop-blur-sm rounded-xl p-2 flex items-center gap-2.5 shadow-lg transition z-10"
                  >
                    <img
                      src={thumb}
                      alt={title}
                      className="w-10 h-12 rounded-lg object-cover object-top shrink-0 bg-gray-100"
                      loading="lazy"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold text-gray-900 line-clamp-2 leading-tight">
                        {title}
                      </p>
                      {priceUSD > 0 && (
                        <p className="text-[11px] font-bold text-gray-900 mt-0.5">
                          {formatPrice(priceUSD)}
                        </p>
                      )}
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
