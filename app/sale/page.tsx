import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getCatalogProducts, getFilterFacetOptions } from '@/lib/catalog';
import DatabaseCatalogView from '@/components/DatabaseCatalogView';
import { Tag } from 'lucide-react';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Blessed Friday & Designer Sale | Up to 30% Off — Sanaulla Store',
  description:
    'Save up to 30% on 100% original Pakistani designer clothing across women, men, kids, and Eid collections.',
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

export default async function SalePage({ searchParams }: { searchParams: SearchParams }) {
  const page = Math.max(1, Number(searchParams.page || 1));
  const maxPrice = searchParams.maxPrice ? Number(searchParams.maxPrice) : undefined;

  const [catalog, facets] = await Promise.all([
    getCatalogProducts({
      onSaleOnly: true,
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
      sortBy: searchParams.sort || 'price-low',
      page,
      limit: 12,
    }),
    getFilterFacetOptions(),
  ]);

  return (
    <div className="bg-white">
      <section className="w-full bg-black text-white py-10 border-b border-gray-800">
        <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-black uppercase tracking-widest text-[#dca626] flex items-center gap-1.5 mb-2">
            <Tag className="w-4 h-4" /> BLESSED FRIDAY &amp; SEASONAL MARKDOWNS
          </span>
          <h1 className="text-3xl sm:text-4xl font-black font-serif-heading">
            Designer Sale — Up to 30% Off
          </h1>
          <p className="text-xs sm:text-sm text-gray-300 mt-2 max-w-2xl">
            Limited-time markdowns on authentic luxury lawn, pret, formals, menswear, and kids&apos; collections. Use code BLESSED30 at checkout.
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
            sortBy: searchParams.sort || 'price-low',
          }}
        />
      </Suspense>
    </div>
  );
}
