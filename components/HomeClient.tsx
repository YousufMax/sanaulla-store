'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import ProductCard from '@/components/ProductCard';
import BrandRail, { type BrandRailItem } from '@/components/BrandRail';
import ShopTheLook from '@/components/ShopTheLook';
import { DEFAULT_BANNERS, type StorefrontBannerConfig } from '@/lib/banners';
import type { Product } from '@/types';
import { ArrowRight, Award, ChevronLeft, ChevronRight } from 'lucide-react';

export interface StorefrontCategoryTab {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  count: number;
}

interface HomeClientProps {
  products: Product[];
  banners?: StorefrontBannerConfig;
  brands?: BrandRailItem[];
  categories?: StorefrontCategoryTab[];
}

export default function HomeClient({
  products,
  banners = DEFAULT_BANNERS,
  brands,
  categories,
}: HomeClientProps) {
  const heroSlides = banners.heroSlides.length > 0 ? banners.heroSlides : DEFAULT_BANNERS.heroSlides;
  const [currentSlide, setCurrentSlide] = useState(0);
  const safeSlideIndex = currentSlide < heroSlides.length ? currentSlide : 0;
  const activeSlide = heroSlides[safeSlideIndex];
  const [activeTab, setActiveTab] = useState<string>('all');

  const categoryTabs: Array<{ slug: string; label: string }> =
    categories && categories.length > 0
      ? [
          { slug: 'all', label: 'All Collections' },
          ...categories.map((c) => ({ slug: c.slug, label: c.name })),
        ]
      : [
          { slug: 'all', label: 'All Collections' },
          { slug: 'women', label: 'Women' },
          { slug: 'men', label: 'Men' },
          { slug: 'kids', label: 'Kids' },
          { slug: 'festive', label: 'Festive' },
          { slug: 'pret', label: 'Pret' },
          { slug: 'unstitched', label: 'Unstitched' },
        ];

  const filteredProducts =
    activeTab === 'all'
      ? products
      : products.filter(
          (p) =>
            p.category === activeTab ||
            p.subCategory?.toLowerCase() === activeTab.toLowerCase() ||
            p.subCategory?.toLowerCase().includes(activeTab.toLowerCase())
        );

  const festiveProducts = products.filter(
    (p) => p.category === 'festive' || p.category === 'eid' || p.subCategory?.includes('Formal')
  );

  const bestSellers = products.filter((p) => p.isBestseller);
  const womenPret = products.filter((p) => p.subCategory === 'Pret' || p.category === 'pret');
  const unstitched = products.filter(
    (p) => p.subCategory === 'Unstitched' || p.category === 'unstitched'
  );

  const menPreviewImg =
    banners.menSpotlight.image ||
    products.find((p) => p.category === 'men')?.image ||
    DEFAULT_BANNERS.menSpotlight.image;
  const kidsPreviewImg =
    banners.kidsSpotlight.image ||
    products.find((p) => p.category === 'kids')?.image ||
    DEFAULT_BANNERS.kidsSpotlight.image;

  return (
    <div className="bg-white">
      {/* 1. Grand Hero Campaign Carousel */}
      <section className="w-full relative bg-[#faede0] overflow-hidden" data-purpose="hero-banner">
        <div className="relative w-full overflow-hidden">
          <div className="w-full overflow-hidden relative" style={{ height: 'clamp(280px, 38vw, 560px)' }}>
            <img
              src={activeSlide.image}
              alt={activeSlide.title || 'Sanaulla Storefront Banner'}
              className="w-full h-full object-cover block gsap-hero-img transition-opacity duration-700"
              style={{
                objectPosition: 'center 85%',
                opacity: (activeSlide.imageOpacity ?? 100) / 100,
              }}
            />

            <div
              className="absolute inset-0 flex items-end"
              style={{
                background: `linear-gradient(to top, rgba(0,0,0,${(activeSlide.overlayOpacity ?? 50) / 100}), rgba(0,0,0,0.08) 55%, transparent)`,
              }}
            >
              <div className="max-w-[1720px] mx-auto w-full p-6 sm:p-10 lg:p-14 text-white flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="max-w-2xl gsap-fade-up">
                  {activeSlide.tag && (
                    <span className="inline-block bg-[#dca626] text-black text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-sm mb-2">
                      {activeSlide.tag}
                    </span>
                  )}
                  {activeSlide.title && (
                    <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight font-serif-heading drop-shadow-md">
                      {activeSlide.title}
                    </h1>
                  )}
                  {activeSlide.subtitle && (
                    <p className="text-xs sm:text-sm text-gray-200 font-medium mt-1">
                      {activeSlide.subtitle}
                    </p>
                  )}
                </div>

                {activeSlide.cta && (
                  <Link
                    href={activeSlide.link || '/'}
                    className="inline-flex items-center gap-2 bg-[#e00078] hover:bg-[#b31265] text-white text-xs font-bold px-6 py-3.5 rounded shadow-xl uppercase tracking-wider transition group w-fit"
                  >
                    <span>{activeSlide.cta}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCurrentSlide((prev) => (prev === 0 ? heroSlides.length - 1 : prev - 1))}
              className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/70 hover:bg-white text-black shadow-md transition"
              aria-label="Previous Slide"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setCurrentSlide((prev) => (prev === heroSlides.length - 1 ? 0 : prev + 1))}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/70 hover:bg-white text-black shadow-md transition"
              aria-label="Next Slide"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. Brand Marquee Rail */}
      <div id="brands">
        <BrandRail brands={brands} />
      </div>

      {/* 3. Shop The Look Video Carousel */}
      <ShopTheLook
        items={banners.shopTheLook}
        products={products}
        categories={categories}
      />

      {/* 4. Admin-Ordered Category Showcase Sections */}
      {(categories && categories.length > 0
        ? categories
        : [
            { id: 'women', name: 'Women', slug: 'women', sortOrder: 1, count: 0 },
            { id: 'men', name: 'Men', slug: 'men', sortOrder: 2, count: 0 },
            { id: 'kids', name: 'Kids', slug: 'kids', sortOrder: 3, count: 0 },
          ]
      ).map((cat, idx) => {
        const catProducts = products.filter(
          (p) =>
            p.category === cat.slug ||
            p.subCategory?.toLowerCase() === cat.name.toLowerCase()
        );
        if (catProducts.length === 0) return null;
        const catHref =
          cat.slug === 'women' || cat.slug === 'men' || cat.slug === 'kids'
            ? `/${cat.slug}`
            : `/collections/${cat.slug}`;
        const bgClass =
          idx % 2 === 0
            ? 'bg-white'
            : 'bg-gray-50/50 border-y border-gray-100';

        return (
          <section
            key={cat.id}
            id={cat.slug}
            className={`py-10 sm:py-12 ${bgClass}`}
            data-purpose={`category-section-${cat.slug}`}
          >
            <div className="max-w-[1720px] mx-auto px-4 sm:px-6">
              <div className="flex items-center justify-between mb-7 gap-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 font-serif-heading">
                  {cat.name}
                </h2>
                <Link
                  href={catHref}
                  className="text-xs font-bold text-[#e00078] hover:underline uppercase tracking-wider inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <span>View All {cat.name}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
                {catProducts.slice(0, 8).map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </div>
          </section>
        );
      })}

      {/* 5. Best Sellers Section */}
      {(() => {
        const bsConfig = banners.bestSellersSection ?? {
          enabled: true,
          tag: 'Trending Worldwide',
          title: 'Best Selling Designer Outfits',
          maxItems: 4,
          productSlugs: [],
        };
        if (bsConfig.enabled === false) return null;
        const picked =
          bsConfig.productSlugs && bsConfig.productSlugs.length > 0
            ? bsConfig.productSlugs
                .map((s) => products.find((p) => p.slug === s))
                .filter((p): p is Product => Boolean(p))
            : bestSellers;
        if (picked.length === 0) return null;

        return (
          <section className="py-12 bg-white max-w-[1720px] mx-auto px-4 sm:px-6" data-purpose="best-sellers">
            <div className="flex flex-col sm:flex-row items-center justify-between mb-8">
              <div>
                {bsConfig.tag && (
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#dca626]" />
                    <span className="text-xs font-bold uppercase tracking-widest text-gray-400">
                      {bsConfig.tag}
                    </span>
                  </div>
                )}
                {bsConfig.title && (
                  <h2 className="text-2xl sm:text-3xl font-black text-gray-900 font-serif-heading mt-1">
                    {bsConfig.title}
                  </h2>
                )}
              </div>
              <Link
                href="/best-sellers"
                className="text-xs font-bold text-[#e00078] hover:underline uppercase tracking-wider flex items-center gap-1 mt-2 sm:mt-0"
              >
                <span>View All Bestsellers</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {picked.slice(0, bsConfig.maxItems || 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        );
      })()}

      {/* 8. Men & Kids Highlights */}
      <section className="py-12 bg-white max-w-[1720px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="relative rounded-lg overflow-hidden bg-gray-900 text-white p-8 sm:p-12 flex flex-col justify-between min-h-[380px] group">
            <div
              className="absolute inset-0 group-hover:scale-105 transition-transform duration-700 bg-cover bg-center"
              style={{
                backgroundImage: `url(${menPreviewImg})`,
                opacity: (banners.menSpotlight.imageOpacity ?? 90) / 100,
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(to top, rgba(0,0,0,${(banners.menSpotlight.overlayOpacity ?? 45) / 100}), rgba(0,0,0,${((banners.menSpotlight.overlayOpacity ?? 45) * 0.45) / 100}), transparent)`,
              }}
            />
            <div className="relative z-10">
              <span className="bg-white/20 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                {banners.menSpotlight.tag}
              </span>
              <h3 className="text-2xl sm:text-3xl font-black font-serif-heading mt-2">
                {banners.menSpotlight.title}
              </h3>
              <p className="text-xs text-gray-300 mt-1 max-w-sm">
                {banners.menSpotlight.subtitle}
              </p>
            </div>
            <div className="relative z-10 pt-6">
              <Link
                href={banners.menSpotlight.link}
                className="inline-flex items-center gap-2 bg-white text-black hover:bg-[#e00078] hover:text-white text-xs font-bold px-5 py-2.5 rounded transition uppercase tracking-wider"
              >
                <span>{banners.menSpotlight.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="relative rounded-lg overflow-hidden bg-rose-950 text-white p-8 sm:p-12 flex flex-col justify-between min-h-[380px] group">
            <div
              className="absolute inset-0 group-hover:scale-105 transition-transform duration-700 bg-cover bg-center"
              style={{
                backgroundImage: `url(${kidsPreviewImg})`,
                opacity: (banners.kidsSpotlight.imageOpacity ?? 90) / 100,
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(to top, rgba(0,0,0,${(banners.kidsSpotlight.overlayOpacity ?? 45) / 100}), rgba(0,0,0,${((banners.kidsSpotlight.overlayOpacity ?? 45) * 0.45) / 100}), transparent)`,
              }}
            />
            <div className="relative z-10">
              <span className="bg-[#e00078] text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                {banners.kidsSpotlight.tag}
              </span>
              <h3 className="text-2xl sm:text-3xl font-black font-serif-heading mt-2">
                {banners.kidsSpotlight.title}
              </h3>
              <p className="text-xs text-gray-300 mt-1 max-w-sm">
                {banners.kidsSpotlight.subtitle}
              </p>
            </div>
            <div className="relative z-10 pt-6">
              <Link
                href={banners.kidsSpotlight.link}
                className="inline-flex items-center gap-2 bg-white text-black hover:bg-[#e00078] hover:text-white text-xs font-bold px-5 py-2.5 rounded transition uppercase tracking-wider"
              >
                <span>{banners.kidsSpotlight.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 9. Grand Catalog Grid */}
      <section className="py-12 bg-white max-w-[1720px] mx-auto px-4 sm:px-6" id="sale" data-purpose="pricing-catalog-grid">
        <div className="flex flex-col sm:flex-row items-center justify-between mb-8 pb-4 border-b border-gray-100 gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-[#e00078]">
              Full Collection
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 font-serif-heading mt-1">
              Shop All Arrivals{' '}
              <span className="text-sm font-sans font-medium text-gray-500">
                ({filteredProducts.length} products)
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap gap-2 text-xs font-bold uppercase tracking-wider">
            {categoryTabs.map((tab) => (
              <button
                type="button"
                key={tab.slug}
                onClick={() => setActiveTab(tab.slug)}
                className={`px-4 py-2 rounded-full border transition ${
                  activeTab === tab.slug
                    ? 'border-[#e00078] bg-[#e00078] text-white shadow-sm'
                    : 'border-gray-200 text-gray-700 hover:border-gray-400 bg-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {filteredProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
