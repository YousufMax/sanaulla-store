import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getCatalogProducts, getFilterFacetOptions } from '@/lib/catalog';
import DatabaseCatalogView from '@/components/DatabaseCatalogView';
import { Sparkles } from 'lucide-react';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: "Women's Designer Clothing & Luxury Formals | Sanaulla Store",
  description:
    'Shop 100% original Pakistani women clothing: unstitched lawn, luxury chiffon formals, ready-to-wear pret, and winter velvet from Maria.B, Sana Safinaz, and Baroque.',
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

export default async function WomenClothingPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const categorySlugs = ['women', 'eid', 'festive', 'pret', 'unstitched'];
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

  const CATEGORY_CIRCLES = [
    { name: 'Luxury Pret', tag: 'Pret', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA91JvFOOwUmzGSRRqtjimYczuzk-Ru2nkV4nssfWdQK0DH4lPmKSVmzgzQDMsfg3LPTEL__-AUmtCgv5k0RuVzoWEEnW6KrIGbR9vjdStPTVOUrSVdydCI-KhJ5FukWD-npCVT4oCPMe7YqAN1BNso9yWd60bvB94rrAfWbJeQGEMOr4nL09PzSd4o4Db0q6spH026eA3SSsbwtZxWkI1-_52D236iFCAyTOo7uyY' },
    { name: 'Unstitched', tag: 'Unstitched', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAWZ7ZHoqdNxHZeHfNZ50bNT8-6Td7A88anUPEij3W8PfkayBk5yeJOpPm0T8ITIruz7HWHTeSvOKwDEY60RlLHvWQOCkNr3CVVA1XDTBk7tFidszS-Y0h7D6ufR_oXo0sZH1VSgaqAU8XeRRZUTDSxdxwf00GiYv0-pOeGfA3xPWjuLW2D8aFovl6vgfizeLQP8XjRjgmVyjBOG-3HY3CVOQllXH4CtWo9IAtOmvQ' },
    { name: 'Festive Formals', tag: 'Luxury Formals', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCbkphzCbg8RuZRifyvm79nxxebY2RhuMHaXY0LW45iWx5zhToo_ddQd_iI6Iq-OzMp-iG1KAUc9VrOEL12HxdNp-KlXwKqu7vHUEQXO7Q9Q-z9gnpwt3AAOs72ogRsAIavfZ591C3zB6ErTolJYjrIT9ZvAEMqx6nG9rZCxjHGOsxZBquS8IGVpJufg2p1-Uj7_myqO8A2R5BiHwRCtjWuVktpqcuCByQM-MsTDuK60PPzjpgErFbM' },
    { name: 'Chiffon Suits', tag: 'Chiffon', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDwZnhnNhBtm7V4byrx3pKNJUXNFqRXutvnNt52QhYn4QngaSSOGMOWFmmqcBjxJ5XRjYLuxRhAiPKhEIR11Y9ST6jT0Ak6OCV3UPlcrGGOjOLygxSdsIX5zw0a9BTX1nUHwanxJwGALJNL5KlXDU7EOy5bqcT8L4FjiB6_vcNLZE4altpGWfJAa_oFuk36dcZBHbUqpLyG1UUwepAmBkTn7Y4AfA-hkkW5iv7y244' },
    { name: 'Lawn 3-Piece', tag: 'Lawn & Organza', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBCZz36zgS7qmF-Shqy4OuPmYA7Z8FtUsRiCJ6400Hg1VBN8t_M7hfxHRWBs0ii5j5uIOm8JeJh0ySDq3diNQECQwBCpWFJFXiRSY-e65Wgou4mM4G2RZW2nxRnx1nC4CuZ2O8Ml8sBC9cj4qSmlNBBicVdnKli4vUsDDSfkKY8kOo4u3L-yY70o5XtfGaFn8sheMEUUU55clyjU5JqwFT9huyDuoyMiBGN51nE7AY' },
    { name: 'Winter Velvet', tag: 'Festive Wear', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDlW9D9GyeNgJkJxWAVFTCDOO1uQrU-ipCC3bhr-srdIrDAZ9ccIolZAueIwBES7jWlg77mY0PpHHHXQ1wJ31gQGyT69BVMizJ6AF75ldiYuCxmJdMj9bC91MZloU-958itcXz-Qm7Up2ahGFWgv6AacyPtmYNkzX-QnbJrZpcUQJqwz6DkzDVQeQQgNqTc7Zef_nVrjzwhe9Ai45oi2crruSL2_3I5oWRBpD7cYSg' },
  ];

  return (
    <div className="bg-white">
      <section className="w-full bg-[#f6f2ec] border-b border-gray-200" data-purpose="editorial-campaign-banner">
        <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-xl gsap-fade-up">
            <span className="text-xs font-black uppercase tracking-widest text-[#e00078] flex items-center gap-1.5 mb-2">
              <Sparkles className="w-4 h-4" />
              SANAULLA WOMEN&apos;S COUTURE 2026
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-gray-900 font-serif-heading leading-tight">
              Women&apos;s Designer Wear &amp; Luxury Pakistani Formals
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-3 leading-relaxed">
              Explore 100% original unstitched luxury lawn, ready-to-wear pret tunics, embellished chiffons, and bridal formals from Pakistan’s most celebrated designers.
            </p>
          </div>
          <div className="w-full md:w-1/2 max-w-lg aspect-[16/9] rounded-lg overflow-hidden shadow-lg border border-white">
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuAWZ7ZHoqdNxHZeHfNZ50bNT8-6Td7A88anUPEij3W8PfkayBk5yeJOpPm0T8ITIruz7HWHTeSvOKwDEY60RlLHvWQOCkNr3CVVA1XDTBk7tFidszS-Y0h7D6ufR_oXo0sZH1VSgaqAU8XeRRZUTDSxdxwf00GiYv0-pOeGfA3xPWjuLW2D8aFovl6vgfizeLQP8XjRjgmVyjBOG-3HY3CVOQllXH4CtWo9IAtOmvQ"
              alt="Women Designer Collection"
              className="w-full h-full object-cover object-top"
            />
          </div>
        </div>
      </section>

      <section className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8 py-8 border-b border-gray-100">
        <h2 className="text-center text-xs font-bold uppercase tracking-widest text-gray-400 mb-6">
          Shop Women&apos;s Collections By Category
        </h2>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-4 sm:gap-6 text-center">
          {CATEGORY_CIRCLES.map((cat) => (
            <Link
              key={cat.name}
              href={`/women?subCategory=${encodeURIComponent(cat.tag)}`}
              className="group flex flex-col items-center"
            >
              <div
                className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden p-1 border-2 transition-all duration-300 shadow-sm ${
                  searchParams.subCategory === cat.tag
                    ? 'border-[#e00078] scale-105 shadow-md'
                    : 'border-gray-200 group-hover:border-[#e00078]'
                }`}
              >
                <img
                  src={cat.img}
                  alt={cat.name}
                  className="w-full h-full object-cover rounded-full group-hover:scale-110 transition-transform duration-500"
                />
              </div>
              <span className="text-xs font-bold mt-2 text-gray-800 group-hover:text-[#e00078]">
                {cat.name}
              </span>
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
