import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError } from '@/lib/errors';
import { CANONICAL_PRODUCT_CSV_HEADERS, stringifyCsv } from '@/lib/csv';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await requireStaffPermission(PERMISSIONS.PRODUCTS_READ, req);
    const { searchParams } = new URL(req.url);
    const categoryId = searchParams.get('categoryId');
    const status = searchParams.get('status'); // ACTIVE | DRAFT
    const idsParam = searchParams.get('ids');
    const ids = idsParam
      ? idsParam
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : null;

    const products = await prisma.product.findMany({
      where: {
        deletedAt: null,
        ...(ids && ids.length > 0 ? { id: { in: ids } } : {}),
        ...(categoryId ? { categoryId } : {}),
        ...(status === 'ACTIVE' ? { isActive: true } : status === 'DRAFT' ? { isActive: false } : {}),
      },
      orderBy: [{ createdAt: 'desc' }],
      include: {
        brand: { select: { name: true } },
        category: { select: { name: true } },
        subcategory: { select: { name: true } },
        images: { orderBy: { sortOrder: 'asc' }, take: 5 },
        variants: {
          orderBy: { sku: 'asc' },
          include: { inventory: true },
        },
      },
    });

    const csvRows: Array<Record<string, string | number | boolean | null>> = [];
    for (const p of products) {
      const imgs = p.images.map((i) => i.url);
      const regularPrice = p.originalPriceUSD
        ? Number(p.originalPriceUSD).toFixed(2)
        : Number(p.priceUSD).toFixed(2);
      const salePrice = Number(p.priceUSD).toFixed(2);

      if (p.variants.length === 0) {
        csvRows.push({
          'Product Name': p.title,
          'Product Slug': p.slug,
          Description: p.description || '',
          Category: p.category.name,
          Subcategory: p.subcategory?.name || '',
          Brand: p.brand.name,
          'Regular Price': regularPrice,
          'Sale Price': salePrice,
          'Parent SKU': p.skuPrefix,
          Color: p.color || '',
          Size: 'Default',
          'Variant SKU': `${p.skuPrefix}-DEFAULT`,
          'Stock Quantity': 0,
          'Image 1': imgs[0] || '',
          'Image 2': imgs[1] || '',
          'Image 3': imgs[2] || '',
          'Image 4': imgs[3] || '',
          'Image 5': imgs[4] || '',
          'Product Status': p.isActive ? 'ACTIVE' : 'DRAFT',
          Fabric: p.fabric || '',
          Gender: p.gender || '',
          'Product Type': p.productType || '',
          Barcode: '',
          'Weight (g)': p.weightGrams ?? '',
          Tags: p.tags.join(','),
          'SEO Title': p.seoTitle || '',
          'SEO Description': p.seoDescription || '',
          'Stitching Type': 'STITCHED',
          'Track Inventory': p.trackInventory ? 'true' : 'false',
        });
        continue;
      }

      for (const v of p.variants) {
        csvRows.push({
          'Product Name': p.title,
          'Product Slug': p.slug,
          Description: p.description || '',
          Category: p.category.name,
          Subcategory: p.subcategory?.name || '',
          Brand: p.brand.name,
          'Regular Price': regularPrice,
          'Sale Price': v.priceUSD ? Number(v.priceUSD).toFixed(2) : salePrice,
          'Parent SKU': p.skuPrefix,
          Color: v.color || p.color || '',
          Size: v.size,
          'Variant SKU': v.sku,
          'Stock Quantity': v.inventory?.quantityAvailable ?? 0,
          'Image 1': imgs[0] || '',
          'Image 2': imgs[1] || '',
          'Image 3': imgs[2] || '',
          'Image 4': imgs[3] || '',
          'Image 5': imgs[4] || '',
          'Product Status': p.isActive ? 'ACTIVE' : 'DRAFT',
          Fabric: p.fabric || '',
          Gender: p.gender || '',
          'Product Type': p.productType || '',
          Barcode: v.barcode || '',
          'Weight (g)': p.weightGrams ?? '',
          Tags: p.tags.join(','),
          'SEO Title': p.seoTitle || '',
          'SEO Description': p.seoDescription || '',
          'Stitching Type': v.stitchingType,
          'Track Inventory': p.trackInventory ? 'true' : 'false',
        });
      }
    }

    const csv = stringifyCsv(CANONICAL_PRODUCT_CSV_HEADERS, csvRows);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="sanaulla-catalog-export.csv"',
      },
    });
  } catch (error) {
    return handleApiError(error, 'AdminProductsExport');
  }
}
