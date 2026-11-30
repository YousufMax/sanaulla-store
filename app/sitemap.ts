import type { MetadataRoute } from 'next';
import { prisma } from '@/lib/db';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = [
    '',
    '/women',
    '/men',
    '/kids',
    '/eid-collection-2026',
    '/new-arrivals',
    '/best-sellers',
    '/sale',
    '/brands',
  ].map((route) => ({
    url: `${APP_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: 'daily' as const,
    priority: route === '' ? 1.0 : 0.85,
  }));

  try {
    const [products, brands] = await Promise.all([
      prisma.product.findMany({
        where: { isActive: true, deletedAt: null },
        select: { slug: true, updatedAt: true },
      }),
      prisma.brand.findMany({
        where: { deletedAt: null },
        select: { slug: true, updatedAt: true },
      }),
    ]);

    const productRoutes = products.map((p) => ({
      url: `${APP_URL}/products/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }));

    const brandRoutes = brands.map((b) => ({
      url: `${APP_URL}/brands/${b.slug}`,
      lastModified: b.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.75,
    }));

    return [...staticRoutes, ...brandRoutes, ...productRoutes];
  } catch {
    return staticRoutes;
  }
}
