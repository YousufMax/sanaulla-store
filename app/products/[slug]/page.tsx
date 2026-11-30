import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getProductDetailBySlug } from '@/lib/catalog';
import ProductDetailClient from '@/components/ProductDetailClient';

export const dynamic = 'force-dynamic';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const detail = await getProductDetailBySlug(params.slug);
  if (!detail) {
    return {
      title: 'Product Not Found | Sanaulla Store',
    };
  }

  const { product } = detail;
  const canonicalUrl = `${APP_URL}/products/${product.slug}`;
  const title = `${product.title} | ${product.brand.name} — Sanaulla Store`;
  const description =
    product.description?.slice(0, 155) ||
    `Shop 100% original ${product.brand.name} ${product.title} in ${product.fabric || 'luxury fabric'} at Sanaulla - The Big Store with express worldwide delivery.`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'Sanaulla - The Big Store',
      images: product.images.slice(0, 5).map((img) => ({
        url: img.url,
        alt: img.alt,
      })),
      type: 'website',
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const detail = await getProductDetailBySlug(params.slug);
  if (!detail) {
    notFound();
  }

  const { product, relatedProducts, similarProducts, frequentlyBoughtTogether } = detail;
  const canonicalUrl = `${APP_URL}/products/${product.slug}`;

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': product.variants.length > 1 ? ['Product', 'ProductGroup'] : 'Product',
    name: product.title,
    description: product.description || product.title,
    sku: product.skuPrefix,
    productGroupID: product.skuPrefix,
    brand: {
      '@type': 'Brand',
      name: product.brand.name,
    },
    image: product.images.map((i) => i.url),
    offers: {
      '@type': 'Offer',
      url: canonicalUrl,
      priceCurrency: 'USD',
      price: product.priceUSD,
      availability:
        product.totalStock > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    },
    ...(product.variants.length > 1
      ? {
          variesBy: ['https://schema.org/size'],
          hasVariant: product.variants.map((v) => ({
            '@type': 'Product',
            sku: v.sku,
            name: `${product.title} - ${v.size}`,
            size: v.size,
            offers: {
              '@type': 'Offer',
              priceCurrency: 'USD',
              price: v.priceUSD ?? product.priceUSD,
              availability:
                v.quantityAvailable > 0
                  ? 'https://schema.org/InStock'
                  : 'https://schema.org/OutOfStock',
            },
          })),
        }
      : {}),
    ...(product.reviewsCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: product.ratingAvg,
            reviewCount: product.reviewsCount,
          },
        }
      : {}),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: APP_URL },
      {
        '@type': 'ListItem',
        position: 2,
        name: product.category.name,
        item: `${APP_URL}/${product.category.slug === 'eid' ? 'eid-collection-2026' : product.category.slug}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.brand.name,
        item: `${APP_URL}/brands/${product.brand.slug}`,
      },
      { '@type': 'ListItem', position: 4, name: product.title, item: canonicalUrl },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <ProductDetailClient
        product={product}
        relatedProducts={relatedProducts}
        similarProducts={similarProducts}
        frequentlyBoughtTogether={frequentlyBoughtTogether}
      />
    </>
  );
}
