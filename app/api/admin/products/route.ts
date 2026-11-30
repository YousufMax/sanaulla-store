import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError, NotFoundError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await requireStaffPermission(PERMISSIONS.PRODUCTS_READ, req);
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search')?.trim();
    const format = searchParams.get('format');

    const [products, brands, categories] = await Promise.all([
      prisma.product.findMany({
        where: {
          deletedAt: null,
          ...(search
            ? {
                OR: [
                  { title: { contains: search, mode: 'insensitive' } },
                  { skuPrefix: { contains: search, mode: 'insensitive' } },
                ],
              }
            : {}),
        },
        orderBy: [
          { category: { sortOrder: 'asc' } },
          { isFeatured: 'desc' },
          { sortOrder: 'asc' },
          { createdAt: 'desc' },
        ],
        include: {
          brand: { select: { id: true, name: true } },
          category: { select: { id: true, name: true } },
          images: { orderBy: { sortOrder: 'asc' }, take: 1 },
          variants: { include: { inventory: true } },
        },
      }),
      prisma.brand.findMany({ where: { deletedAt: null }, orderBy: { name: 'asc' } }),
      prisma.category.findMany({
        where: { deletedAt: null },
        orderBy: { sortOrder: 'asc' },
        include: { subcategories: { orderBy: { name: 'asc' } } },
      }),
    ]);

    if (format === 'csv') {
      const header = 'ID,SKU,Title,Brand,Category,PriceUSD,OriginalPriceUSD,Active,Stock\n';
      const rows = products
        .map((p) => {
          const totalStock = p.variants.reduce(
            (s, v) => s + (v.inventory?.quantityAvailable ?? 0),
            0
          );
          return `"${p.id}","${p.skuPrefix}","${p.title.replace(/"/g, '""')}","${p.brand.name}","${p.category.name}",${p.priceUSD},${p.originalPriceUSD ?? ''},${p.isActive},${totalStock}`;
        })
        .join('\n');

      return new NextResponse(header + rows, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="sanaulla-products.csv"',
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: { products, brands, categories },
    });
  } catch (error) {
    return handleApiError(error, 'AdminProductsGet');
  }
}

export async function POST(req: NextRequest) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.PRODUCTS_WRITE, req);
    const body = await req.json();

    // Support duplicating an existing product
    if (body.action === 'duplicate' && body.productId) {
      const source = await prisma.product.findUnique({
        where: { id: body.productId },
        include: { images: true, variants: { include: { inventory: true } }, attributes: true },
      });
      if (!source) throw new NotFoundError('Source product not found');

      const suffix = Date.now().toString().slice(-5);
      const duplicated = await prisma.$transaction(async (tx) => {
        const created = await tx.product.create({
          data: {
            title: `${source.title} (Copy)`,
            slug: `${source.slug}-copy-${suffix}`.slice(0, 180),
            skuPrefix: `${source.skuPrefix}-CP${suffix}`,
            description: source.description,
            brandId: source.brandId,
            categoryId: source.categoryId,
            subcategoryId: source.subcategoryId,
            priceUSD: source.priceUSD,
            originalPriceUSD: source.originalPriceUSD,
            fabric: source.fabric,
            color: source.color,
            isActive: false,
            images: {
              create: source.images.map((i) => ({
                url: i.url,
                alt: i.alt,
                isPrimary: i.isPrimary,
                sortOrder: i.sortOrder,
              })),
            },
            attributes: {
              create: source.attributes.map((a) => ({ name: a.name, value: a.value })),
            },
          },
        });

        for (const v of source.variants) {
          const newVar = await tx.productVariant.create({
            data: {
              productId: created.id,
              sku: `${v.sku}-CP${suffix}`,
              size: v.size,
              color: v.color,
              stitchingType: v.stitchingType,
              priceUSD: v.priceUSD,
            },
          });
          await tx.inventory.create({
            data: { variantId: newVar.id, quantityAvailable: 10 },
          });
        }
        return created;
      });

      await recordAuditLog({
        userId: staffCtx.userId,
        action: 'PRODUCT_DUPLICATED',
        entityType: 'Product',
        entityId: duplicated.id,
      });

      return NextResponse.json({ success: true, data: duplicated }, { status: 201 });
    }

    return NextResponse.json({ success: false, error: { message: 'Unsupported action' } }, { status: 400 });
  } catch (error) {
    return handleApiError(error, 'AdminProductsPost');
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.PRODUCTS_WRITE, req);
    const body = await req.json();
    const { id, sortOrder, isFeatured, isBestseller, isActive, categoryId } = body as {
      id?: string;
      sortOrder?: number;
      isFeatured?: boolean;
      isBestseller?: boolean;
      isActive?: boolean;
      categoryId?: string;
    };

    if (!id) {
      return NextResponse.json({ success: false, error: { message: 'Product id is required' } }, { status: 400 });
    }

    const updated = await prisma.product.update({
      where: { id },
      data: {
        ...(typeof sortOrder === 'number' ? { sortOrder: Math.max(0, Math.min(9999, Math.trunc(sortOrder))) } : {}),
        ...(typeof isFeatured === 'boolean' ? { isFeatured } : {}),
        ...(typeof isBestseller === 'boolean' ? { isBestseller } : {}),
        ...(typeof isActive === 'boolean' ? { isActive } : {}),
        ...(typeof categoryId === 'string' && categoryId ? { categoryId, subcategoryId: null } : {}),
      },
      select: { id: true, sortOrder: true, isFeatured: true, isBestseller: true, isActive: true, categoryId: true },
    });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'PRODUCT_UPDATED',
      entityType: 'Product',
      entityId: id,
      metadata: { sortOrder: updated.sortOrder, isFeatured: updated.isFeatured, categoryId: updated.categoryId },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleApiError(error, 'AdminProductsPatch');
  }
}
