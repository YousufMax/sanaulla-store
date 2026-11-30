'use client';

import React from 'react';
import { FEATURED_BRANDS } from '@/data/brands';
import Link from 'next/link';

export interface BrandRailItem {
  name: string;
  slug: string;
  logoUrl?: string | null;
  count: number;
}

interface BrandRailProps {
  brands?: BrandRailItem[];
}

export default function BrandRail({ brands }: BrandRailProps) {
  const sourceBrands: BrandRailItem[] =
    brands && brands.length > 0
      ? [...brands].sort((a, b) => a.name.localeCompare(b.name))
      : [...FEATURED_BRANDS]
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((b) => ({
            name: b.name,
            slug: b.slug,
            logoUrl: `/brands/${b.slug}.svg`,
            count: b.count,
          }));

  // Duplicate for seamless marquee loop
  const brandsList = [...sourceBrands, ...sourceBrands];

  return (
    <section
      className="py-6 border-y border-gray-100 bg-white overflow-hidden relative"
      data-purpose="designer-brand-rail"
    >
      <div className="max-w-[1720px] mx-auto px-4 sm:px-6 mb-3.5 flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500">
          Designer Houses &amp; Labels
        </h3>
        <Link
          href="/brands"
          className="text-[11px] font-bold text-[#e00078] hover:underline uppercase tracking-wider"
        >
          View All Brands ({sourceBrands.length})
        </Link>
      </div>

      <div className="relative w-full overflow-hidden">
        {/* Soft gradient masks on ends */}
        <div className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />

        <div className="flex w-max animate-marquee hover:[animation-play-state:paused] gap-3.5 py-1">
          {brandsList.map((brand, idx) => {
            const logoSrc = brand.logoUrl || `/brands/${brand.slug}.svg`;
            return (
              <Link
                key={`${brand.slug}-${idx}`}
                href={`/brands/${brand.slug}`}
                title={`${brand.name} (${brand.count} items)`}
                className="w-[172px] h-[78px] flex-shrink-0 flex flex-col items-center justify-center px-3 py-2 rounded-xl border border-gray-200/90 hover:border-[#e00078] hover:shadow-md bg-white transition-all duration-200 group"
              >
                <div className="w-[136px] h-[44px] flex items-center justify-center overflow-hidden">
                  <img
                    src={logoSrc}
                    alt={`${brand.name} official logo`}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                    loading="lazy"
                  />
                </div>
                <span className="text-[10px] font-semibold text-gray-400 group-hover:text-[#e00078] transition-colors leading-none mt-1">
                  {brand.count > 0 ? `${brand.count} items` : 'Explore'}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
