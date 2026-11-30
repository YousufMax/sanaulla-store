import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getCatalogProducts, getFilterFacetOptions } from '@/lib/catalog';
import DatabaseCatalogView from '@/components/DatabaseCatalogView';
import { Smile } from 'lucide-react';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Kids Designer Clothing & Festive Outfits | Sanaulla Store',
  description:
    'Shop adorable Pakistani kids clothing: girls ghararas, frocks, raw silk suits, and boys embroidered kurta pajamas crafted with skin-soft fabrics.',
};

interface SearchParams {
  subCategory?: string;
  brand?: string;
  fabric?: string;
  color?: string;
  size?: string;
  gender?: string;
  season?: string;
  inStock?: string;
  maxPrice?: string;
  search?: string;
  sort?: string;
  page?: string;
}

export default async function KidsClothingPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const categorySlugs = ['kids'];
  const page = Math.max(1, Number(searchParams.page || 1));
  const maxPrice = searchParams.maxPrice ? Number(searchParams.maxPrice) : undefined;

  const [catalog, facets] = await Promise.all([
    getCatalogProducts({
      categorySlugs,
      subCategory: searchParams.subCategory,
      brandName: searchParams.brand,
      fabric: searchParams.fabric,
      color: searchParams.color,
      size: searchParams.size,
      gender: searchParams.gender,
      season: searchParams.season,
      inStockOnly: searchParams.inStock === '1',
      maxPrice,
      search: searchParams.search,
      sortBy: searchParams.sort || 'featured',
      page,
      limit: 12,
    }),
    getFilterFacetOptions(categorySlugs),
  ]);

  const KIDS_AGE_CHIPS = [
    { label: 'All Kids Wear', tag: '' },
    { label: 'Girls Festive & Pret', tag: 'Girls Pret' },
    { label: 'Boys Kurta Pajama', tag: 'Boys Festive' },
    { label: 'Toddler Outfits', tag: 'Toddler Outfits' },
    { label: 'Velvet Festive', tag: 'Velvet Festive' },
  ];

  return (
    <div className="bg-white">
      <section className="w-full bg-[#fdfbf7] border-b border-gray-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-xl gsap-fade-up">
            <span className="text-xs font-black uppercase tracking-widest text-[#e00078] flex items-center gap-1.5 mb-2">
              <Smile className="w-4 h-4" />
              SANAULLA JUNIOR FESTIVE 2026
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-gray-900 font-serif-heading leading-tight">
              Designer Kids Clothing &amp; Festive Celebrations
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-3 leading-relaxed">
              Dress your little ones in joy! Discover charming ghararas, frocks, and boys&apos; kurta pajamas crafted with skin-soft breathable fabrics.
            </p>
          </div>
          <div className="w-full md:w-1/2 max-w-md aspect-[4/3] rounded-lg overflow-hidden shadow-lg border border-white">
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuBnkvQ3AsYzLT8jY_zZq3MoTr87U5wyFPWvINM3McxZIDaxN6TvQQqYsROPHWBd3nKvNRJoTzU7Mz1IgDtnMlZJwTyL-wlCeu9PbunBkACWGITjc_JfMDwAzXFNDMHZFGiv7d6WIbFlOTZHbXvI41rIw0a9k3HhxwiOy-GS-tRmuo9GJcHXZ4NJ4qNzCbNsHICnrbaYiVaI1I9_mw-B6GQBdlLxDdjd7FXy76gpZPvVOD5StJgE09H4"
              alt="Kids Festive Collection"
              className="w-full h-full object-cover object-top"
            />
          </div>
        </div>
      </section>

      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-4 text-center">
        <h2 className="text-xl sm:text-2xl font-black text-gray-900 font-serif-heading">
          Explore by Style &amp; Age Group
        </h2>
        <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
          {KIDS_AGE_CHIPS.map((chip) => {
            const active = (searchParams.subCategory || '') === chip.tag;
            return (
              <Link
                key={chip.label}
                href={chip.tag ? `/kids?subCategory=${encodeURIComponent(chip.tag)}` : '/kids'}
                className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition ${
                  active
                    ? 'bg-[#e00078] text-white shadow-sm'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                }`}
              >
                {chip.label}
              </Link>
            );
          })}
        </div>
      </section>

      <Suspense fallback={<div className="py-20 text-center text-xs text-gray-400">Loading catalog...</div>}>
        <DatabaseCatalogView
          items={catalog.items}
          total={catalog.total}
          page={catalog.page}
          totalPages={catalog.totalPages}
          facets={facets}
          activeFilters={{
            subCategory: searchParams.subCategory,
            brandName: searchParams.brand,
            fabric: searchParams.fabric,
            color: searchParams.color,
            size: searchParams.size,
            gender: searchParams.gender,
            season: searchParams.season,
            inStockOnly: searchParams.inStock === '1',
            maxPrice,
            search: searchParams.search,
            sortBy: searchParams.sort,
          }}
        />
      </Suspense>
    </div>
  );
}
