import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getCatalogProducts, getFilterFacetOptions } from '@/lib/catalog';
import DatabaseCatalogView from '@/components/DatabaseCatalogView';
import BrandRail from '@/components/BrandRail';
import { Moon } from 'lucide-react';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Eid Collection 2026 | Luxury Designer Formals — Sanaulla Store',
  description:
    'Celebrate Eid 2026 in unmatched splendour with Suffuse, Maria.B, Bin Ilyas, Afrozeh, and Sana Safinaz. Worldwide express shipping.',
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

export default async function EidCollection2026Page({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const categorySlugs = ['eid', 'festive'];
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

  return (
    <div className="bg-white">
      <section className="relative bg-[#ebe1cd] overflow-hidden">
        <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-xl gsap-fade-up z-10">
            <span className="inline-flex items-center gap-1.5 bg-[#dca626] text-black text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-sm mb-3">
              <Moon className="w-3.5 h-3.5 fill-black" />
              EID UL FITR &amp; EID UL ADHA 2026 COUTURE
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-gray-900 font-serif-heading leading-tight">
              Sanaulla Grand Eid Collection 2026
            </h1>
            <p className="text-xs sm:text-sm text-gray-700 font-medium mt-3 leading-relaxed">
              Celebrate Eid in unmatched splendour. Featuring Suffuse, Maria.B, Bin Ilyas, Afrozeh, and Sana Safinaz with express worldwide dispatch.
            </p>
          </div>
          <div className="w-full md:w-1/2 max-w-lg aspect-[16/9] rounded-lg overflow-hidden shadow-2xl border-4 border-white">
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuCMIWtbIIHtYA8U9zY_JYS6RZbLZ3NSnB4zF3_X7nYnVpZYppO0VurVFQaDkM9mZTLnUG0Jj3N5k_6lIjHhXyJV-4-KrCzBmE5rAJKnJFpvX4Dru0xGRckxQzADl_CN07gy2KLtoAwOo9sWbjgo0rm7tRux6kW9DFyoMvu8eYyfR4U3FkO1kYkZxDIKmTsueqV1TY3J6CN6ztta6TLSEv5tNvXkUIqjFRkUDC0TBbkj_AjkGMStrwP_"
              alt="Eid Collection 2026 Banner"
              className="w-full h-full object-cover object-center"
            />
          </div>
        </div>
      </section>

      <BrandRail />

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
