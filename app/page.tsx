import React from 'react';
import { getCatalogProducts, getAllBrandsWithCounts, getActiveStorefrontCategories } from '@/lib/catalog';
import { getStorefrontBanners } from '@/lib/banners';
import { dtoToStoreProduct } from '@/lib/product-mapper';
import HomeClient from '@/components/HomeClient';

export const dynamic = 'force-dynamic';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export default async function HomePage() {
  let catalog = { items: [] as Awaited<ReturnType<typeof getCatalogProducts>>['items'] };
  let banners = await getStorefrontBanners();
  let rawBrands: Awaited<ReturnType<typeof getAllBrandsWithCounts>> = [];
  let rawCategories: Awaited<ReturnType<typeof getActiveStorefrontCategories>> = [];

  try {
    const [c, b, rBrands, rCats] = await Promise.all([
      getCatalogProducts({ limit: 500, sortBy: 'featured' }),
      getStorefrontBanners(),
      getAllBrandsWithCounts(),
      getActiveStorefrontCategories(),
    ]);
    catalog = c;
    banners = b;
    rawBrands = rBrands;
    rawCategories = rCats;
  } catch (err) {
    console.error('[HomePage] Database query fallback:', err);
  }
  const products = catalog.items.map(dtoToStoreProduct);
  const brands = rawBrands.map((b) => ({
    name: b.name,
    slug: b.slug,
    logoUrl: b.logoUrl,
    count: b._count.products,
  }));
  const categories = rawCategories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    sortOrder: c.sortOrder,
    count: c._count.products,
  }));

  const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Sanaulla - The Big Store',
    url: APP_URL,
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+92-21-111-726285',
      contactType: 'customer service',
    },
  };

  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Sanaulla - The Big Store',
    url: APP_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${APP_URL}/women?search={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />
      <HomeClient products={products} banners={banners} brands={brands} categories={categories} />
    </>
  );
}
