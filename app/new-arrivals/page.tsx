import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getCatalogProducts, getFilterFacetOptions } from '@/lib/catalog';
import DatabaseCatalogView from '@/components/DatabaseCatalogView';
import { Sparkles } from 'lucide-react';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'New Arrivals 2026 | Latest Designer Collections — Sanaulla Store',
  description:
    'Discover the newest Pakistani designer arrivals across luxury pret, unstitched lawn, eid formals, menswear, and kids festive wear.',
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

export default async function NewArrivalsPage({ searchParams }: { searchParams: SearchParams }) {
  const page = Math.max(1, Number(searchParams.page || 1));
  const maxPrice = searchParams.maxPrice ? Number(searchParams.maxPrice) : undefined;

  const [catalog, facets] = await Promise.all([
    getCatalogProducts({
      isNew: true,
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
      sortBy: searchParams.sort || 'newest',
      page,
      limit: 12,
    }),
    getFilterFacetOptions(),
  ]);

  return (
    <div className="bg-white">
      <section className="w-full bg-[#fdfbf7] border-b border-gray-200 py-10">
        <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-black uppercase tracking-widest text-[#e00078] flex items-center gap-1.5 mb-2">
            <Sparkles className="w-4 h-4" /> JUST LAUNCHED
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-gray-900 font-serif-heading">
            New Arrivals 2026
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-2 max-w-2xl">
            Fresh-off-the-runway releases from Pakistan&apos;s top fashion houses, ready for express worldwide dispatch.
          </p>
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
            sortBy: searchParams.sort || 'newest',
          }}
        />
      </Suspense>
    </div>
  );
}
