import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getCatalogProducts, getFilterFacetOptions } from '@/lib/catalog';
import DatabaseCatalogView from '@/components/DatabaseCatalogView';
import { Sparkles, ShieldCheck } from 'lucide-react';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: "Men's Designer Kurta, Waistcoats & Sherwanis | Sanaulla Store",
  description:
    'Shop authentic Pakistani menswear: bespoke kurta pajama, jamawar waistcoats, Egyptian cotton unstitched suits, and embroidered sherwanis.',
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

export default async function MensClothingPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const categorySlugs = ['men'];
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

  const MEN_CATEGORIES = [
    { title: 'Kurta Pajama', count: '140+ Designs', tag: 'Kurta Pajama' },
    { title: 'Waistcoats', count: '85+ Designs', tag: 'Waistcoats' },
    { title: 'Unstitched Fabric', count: '60+ Fabrics', tag: 'Unstitched' },
    { title: 'Festive Wear', count: '45+ Outfits', tag: 'Festive Wear' },
  ];

  return (
    <div className="bg-white">
      <section className="w-full bg-[#f4f4f4] relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-xl gsap-fade-up">
            <span className="text-xs font-black uppercase tracking-widest text-[#e00078] flex items-center gap-1.5 mb-2">
              <Sparkles className="w-4 h-4" />
              SANAULLA MEN&apos;S COUTURE 2026
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-gray-900 font-serif-heading leading-tight">
              Men&apos;s Designer Apparel &amp; Eastern Formals
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-3 leading-relaxed">
              Discover tailored sophistication with Republic Menswear, Junaid Jamshed, and premium Egyptian Cotton unstitched fabrics.
            </p>
            <div className="mt-4 flex items-center gap-3 text-xs text-gray-500 font-medium">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> Premium Breathable Fabrics
              </span>
              <span>•</span>
              <span>Custom Tailored Cuts</span>
            </div>
          </div>

          <div className="w-full md:w-1/2 max-w-md aspect-[4/3] rounded-lg overflow-hidden shadow-lg">
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuAKc4fMvyhtlv4bXHAe_ocQknkTNZqZsJGDzxfwsJjOpy9RtNTTE5eerJ-zy2q58aRN8xjEOqsjhhB5DO5rkfPmuQpoq-3GuubOGzGroVrBjlD_i-lCzVdwoJ4eLLaXG-1vi2vAKq2HCaLTT3r9yyXJQ1thZ8s6ZEd7MFMPrecTFK6Z99p14wUFdUGHOJJT5gTlJNQCaZAmsgVWfur046RtRVIsI0w7Vy_rfrpAQKRDZucGSdDWBLzW"
              alt="Men's Designer Collection"
              className="w-full h-full object-cover object-top"
            />
          </div>
        </div>
      </section>

      <section className="py-8 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {MEN_CATEGORIES.map((cat) => (
            <Link
              key={cat.title}
              href={`/men?subCategory=${encodeURIComponent(cat.tag)}`}
              className={`p-4 rounded-lg border text-center transition-all duration-300 ${
                searchParams.subCategory === cat.tag
                  ? 'border-[#e00078] bg-pink-50/50 shadow-sm'
                  : 'border-gray-200 hover:border-[#e00078] hover:bg-gray-50'
              }`}
            >
              <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900">
                {cat.title}
              </h2>
              <p className="text-[10px] text-gray-400 mt-1">{cat.count}</p>
            </Link>
          ))}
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
