import type { CatalogProductDTO } from '@/lib/catalog';
import type { Product } from '@/types';

/**
 * Maps a database CatalogProductDTO into the storefront Product shape.
 * Kept in a shared server/client-safe module so Server Components (e.g. app/page.tsx)
 * do not import a helper from a 'use client' module.
 */
export function dtoToStoreProduct(dto: CatalogProductDTO): Product {
  return {
    id: dto.id,
    slug: dto.slug,
    skuPrefix: dto.skuPrefix,
    title: dto.title,
    brand: dto.brand.name,
    priceUSD: dto.priceUSD,
    originalPriceUSD: dto.originalPriceUSD ?? undefined,
    image: dto.images[0]?.url || '',
    secondaryImage: dto.images[1]?.url,
    gallery: dto.images.map((i) => ({ url: i.url, alt: i.alt })),
    category: dto.category.slug,
    subCategory: dto.subcategory?.name,
    fabric: dto.fabric ?? undefined,
    color: dto.color ?? undefined,
    sizes: dto.variants.map((v) => v.size),
    discount: dto.discountPercent ? `${dto.discountPercent}% OFF` : undefined,
    isNew: dto.isNew,
    isBestseller: dto.isBestseller,
    inStock: dto.totalStock > 0,
    rating: dto.ratingAvg,
    reviewsCount: dto.reviewsCount,
    description: dto.description ?? undefined,
  };
}
