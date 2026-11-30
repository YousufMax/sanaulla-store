import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { getCatalogProducts, getFilterFacetOptions } from '@/lib/catalog';
import DatabaseCatalogView from '@/components/DatabaseCatalogView';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const brand = await prisma.brand.findUnique({ where: { slug: params.slug } });
  if (!brand) return { title: 'Brand Not Found | Sanaulla Store' };
  return {
    title: `${brand.name} Official Collection 2026 | Sanaulla Store`,
    description: `Shop 100% original ${brand.name} luxury formals, unstitched lawn, and pret outfits at Sanaulla - The Big Store.`,
  };
}

interface SearchParams {
  subCategory?: string;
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

export default async function BrandCollectionPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: SearchParams;
}) {
  const brand = await prisma.brand.findUnique({
    where: { slug: params.slug, deletedAt: null },
  });
  if (!brand) notFound();

  const page = Math.max(1, Number(searchParams.page || 1));
  const maxPrice = searchParams.maxPrice ? Number(searchParams.maxPrice) : undefined;

  const [catalog, facets] = await Promise.all([
    getCatalogProducts({
      brandSlug: brand.slug,
      subCategory: searchParams.subCategory,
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
    getFilterFacetOptions(),
  ]);

  return (
    <div className="bg-white">
      <section className="w-full bg-[#fdfbf7] border-b border-gray-200 py-10">
        <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-black uppercase tracking-widest text-[#e00078]">
            DESIGNER HOUSE COLLECTION
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-gray-900 font-serif-heading mt-1">
            {brand.name}
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-2">
            100% authentic {brand.name} ensembles dispatched globally from Sanaulla Karachi Flagship.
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
            brandName: brand.name,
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
