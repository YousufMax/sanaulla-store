import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { Prisma } from '@prisma/client';
import { productCreateSchema } from '@/lib/validators';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const brand = searchParams.get('brand');
    const fabric = searchParams.get('fabric');
    const search = searchParams.get('search');
    const maxPrice = searchParams.get('maxPrice');
    const sort = searchParams.get('sort') || 'newest';
    const page = Math.max(1, Number(searchParams.get('page') || 1));
    const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit') || 12)));

    const where: Prisma.ProductWhereInput = {
      isActive: true,
      deletedAt: null,
      ...(category ? { category: { slug: category } } : {}),
      ...(brand ? { brand: { slug: brand } } : {}),
      ...(fabric ? { fabric: { contains: fabric, mode: 'insensitive' } } : {}),
      ...(maxPrice ? { priceUSD: { lte: Number(maxPrice) } } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
              { fabric: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.ProductOrderByWithRelationInput =
      sort === 'price-low'
        ? { priceUSD: 'asc' }
        : sort === 'price-high'
        ? { priceUSD: 'desc' }
        : sort === 'bestselling'
        ? { reviewsCount: 'desc' }
        : { createdAt: 'desc' };

    const [total, items] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          brand: { select: { id: true, name: true, slug: true } },
          category: { select: { id: true, name: true, slug: true } },
          subcategory: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { sortOrder: 'asc' } },
          variants: {
            where: { isActive: true },
            include: { inventory: { select: { quantityAvailable: true } } },
          },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    return handleApiError(error, 'ProductsList');
  }
}

export async function POST(req: NextRequest) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.PRODUCTS_WRITE, req);
    const body = await req.json();
    const data = productCreateSchema.parse(body);

    const created = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          title: data.title,
          slug: data.slug,
          skuPrefix: data.skuPrefix,
          description: data.description,
          brandId: data.brandId,
          categoryId: data.categoryId,
          subcategoryId: data.subcategoryId ?? null,
          priceUSD: data.priceUSD,
          originalPriceUSD: data.originalPriceUSD ?? null,
          fabric: data.fabric,
          color: data.color,
          isNew: data.isNew ?? false,
          isBestseller: data.isBestseller ?? false,
          isFeatured: data.isFeatured ?? false,
          isActive: data.isActive ?? true,
        },
      });

      if (data.attributes && data.attributes.length > 0) {
        await tx.productAttribute.createMany({
          data: data.attributes.map((attr) => ({
            productId: product.id,
            name: attr.name,
            value: attr.value,
          })),
        });
      }

      await tx.productImage.createMany({
        data: data.images.map((img, idx) => ({
          productId: product.id,
          url: img.url,
          alt: img.alt ?? data.title,
          isPrimary: img.isPrimary ?? idx === 0,
          sortOrder: idx,
        })),
      });

      for (const variantInput of data.variants) {
        const variant = await tx.productVariant.create({
          data: {
            productId: product.id,
            sku: variantInput.sku,
            size: variantInput.size,
            color: variantInput.color ?? data.color,
            stitchingType: variantInput.stitchingType,
            priceUSD: variantInput.priceUSD ?? null,
          },
        });

        const inventory = await tx.inventory.create({
          data: {
            variantId: variant.id,
            quantityAvailable: variantInput.initialStock,
          },
        });

        if (variantInput.initialStock > 0) {
          await tx.stockMovement.create({
            data: {
              inventoryId: inventory.id,
              userId: staffCtx.userId,
              type: 'INBOUND',
              quantity: variantInput.initialStock,
              notes: 'Initial stock on product creation',
            },
          });
        }
      }

      return tx.product.findUnique({
        where: { id: product.id },
        include: { images: true, variants: { include: { inventory: true } } },
      });
    });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'PRODUCT_CREATED',
      entityType: 'Product',
      entityId: created?.id,
    });

    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error, 'ProductCreate');
  }
}
