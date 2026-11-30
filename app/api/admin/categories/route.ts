import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError, AppError, NotFoundError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';

export const dynamic = 'force-dynamic';

const categoryCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens')
    .optional(),
  description: z.string().trim().max(1000).optional().nullable(),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  parentId: z.string().cuid().optional().nullable(),
  sizeProfileId: z.string().cuid().optional().nullable(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
  isActive: z.boolean().optional(),
});

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function GET(req: NextRequest) {
  try {
    await requireStaffPermission(PERMISSIONS.PRODUCTS_READ, req);
    const [categories, sizeProfiles] = await Promise.all([
      prisma.category.findMany({
        where: { deletedAt: null },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: {
          parent: { select: { id: true, name: true, slug: true } },
          sizeProfile: { select: { id: true, name: true } },
          subcategories: {
            where: { deletedAt: null },
            orderBy: { name: 'asc' },
            include: { _count: { select: { products: true } } },
          },
          _count: {
            select: {
              products: { where: { deletedAt: null } },
              children: { where: { deletedAt: null } },
            },
          },
        },
      }),
      prisma.sizeProfile.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, name: true, slug: true },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: { categories, sizeProfiles },
    });
  } catch (error) {
    return handleApiError(error, 'AdminCategoriesGet');
  }
}

export async function POST(req: NextRequest) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.PRODUCTS_WRITE, req);
    const body = await req.json();
    const data = categoryCreateSchema.parse(body);
    const slug = data.slug || toSlug(data.name);

    const existing = await prisma.category.findFirst({
      where: {
        deletedAt: null,
        OR: [
          { name: { equals: data.name, mode: 'insensitive' } },
          { slug: { equals: slug, mode: 'insensitive' } },
        ],
      },
    });
    if (existing) {
      throw new AppError(
        `A category with name "${existing.name}" or slug "${existing.slug}" already exists.`,
        409,
        'DUPLICATE_CATEGORY'
      );
    }

    const created = await prisma.category.create({
      data: {
        name: data.name,
        slug,
        description: data.description || null,
        imageUrl: data.imageUrl || null,
        parentId: data.parentId || null,
        sizeProfileId: data.sizeProfileId || null,
        sortOrder: data.sortOrder ?? 0,
        isActive: data.isActive ?? true,
      },
      include: {
        parent: { select: { id: true, name: true } },
        sizeProfile: { select: { id: true, name: true } },
        _count: { select: { products: true, children: true } },
      },
    });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'CATEGORY_CREATED',
      entityType: 'Category',
      entityId: created.id,
      metadata: { name: created.name, slug: created.slug },
    });

    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error, 'AdminCategoriesPost');
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.PRODUCTS_WRITE, req);
    const body = await req.json();

    if (body.action === 'assignProducts') {
      const { targetCategoryId, productIds } = z
        .object({
          targetCategoryId: z.string().cuid(),
          productIds: z.array(z.string().cuid()).min(1, 'Select at least one product'),
        })
        .parse(body);

      const target = await prisma.category.findUnique({ where: { id: targetCategoryId } });
      if (!target || target.deletedAt) throw new NotFoundError('Target category not found');

      const result = await prisma.product.updateMany({
        where: { id: { in: productIds }, deletedAt: null },
        data: { categoryId: targetCategoryId, subcategoryId: null },
      });

      await recordAuditLog({
        userId: staffCtx.userId,
        action: 'CATEGORY_PRODUCTS_ASSIGNED',
        entityType: 'Category',
        entityId: targetCategoryId,
        metadata: { assignedCount: result.count, productIds },
      });

      return NextResponse.json({ success: true, data: { assignedCount: result.count } });
    }

    if (body.action === 'reorder') {
      const { items } = z
        .object({
          items: z.array(
            z.object({
              id: z.string().cuid(),
              sortOrder: z.number().int().min(0).max(9999),
            })
          ).min(1),
        })
        .parse(body);

      await prisma.$transaction(
        items.map((item) =>
          prisma.category.update({
            where: { id: item.id },
            data: { sortOrder: item.sortOrder },
          })
        )
      );

      await recordAuditLog({
        userId: staffCtx.userId,
        action: 'CATEGORIES_REORDERED',
        entityType: 'Category',
        entityId: 'bulk-reorder',
        metadata: { count: items.length },
      });

      return NextResponse.json({ success: true });
    }

    if (body.action === 'reassign') {
      const { sourceCategoryId, targetCategoryId } = z
        .object({
          sourceCategoryId: z.string().cuid(),
          targetCategoryId: z.string().cuid(),
        })
        .parse(body);

      if (sourceCategoryId === targetCategoryId) {
        throw new AppError('Source and target categories must differ.', 400, 'VALIDATION_ERROR');
      }

      const [source, target] = await Promise.all([
        prisma.category.findUnique({ where: { id: sourceCategoryId } }),
        prisma.category.findUnique({ where: { id: targetCategoryId } }),
      ]);
      if (!source || !target) throw new NotFoundError('Category not found');

      const result = await prisma.product.updateMany({
        where: { categoryId: sourceCategoryId, deletedAt: null },
        data: { categoryId: targetCategoryId, subcategoryId: null },
      });

      await recordAuditLog({
        userId: staffCtx.userId,
        action: 'CATEGORY_PRODUCTS_REASSIGNED',
        entityType: 'Category',
        entityId: sourceCategoryId,
        metadata: { targetCategoryId, movedCount: result.count },
      });

      return NextResponse.json({ success: true, data: { movedCount: result.count } });
    }

    const id = z.string().cuid().parse(body.id);
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing || existing.deletedAt) throw new NotFoundError('Category not found');

    if (body.parentId === id) {
      throw new AppError('A category cannot be its own parent.', 400, 'VALIDATION_ERROR');
    }

    const updateSchema = categoryCreateSchema.partial();
    const patch = updateSchema.parse(body);

    const updated = await prisma.category.update({
      where: { id },
      data: {
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.slug !== undefined ? { slug: patch.slug } : {}),
        ...(patch.description !== undefined ? { description: patch.description } : {}),
        ...(patch.imageUrl !== undefined ? { imageUrl: patch.imageUrl } : {}),
        ...(patch.parentId !== undefined ? { parentId: patch.parentId } : {}),
        ...(patch.sizeProfileId !== undefined ? { sizeProfileId: patch.sizeProfileId } : {}),
        ...(patch.sortOrder !== undefined ? { sortOrder: patch.sortOrder } : {}),
        ...(patch.isActive !== undefined
          ? { isActive: patch.isActive, archivedAt: patch.isActive ? null : new Date() }
          : {}),
      },
    });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'CATEGORY_UPDATED',
      entityType: 'Category',
      entityId: updated.id,
      metadata: { isActive: updated.isActive },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleApiError(error, 'AdminCategoriesPatch');
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.PRODUCTS_DELETE, req);
    const { searchParams } = new URL(req.url);
    const id = z.string().cuid().parse(searchParams.get('id'));

    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            products: { where: { deletedAt: null } },
            children: { where: { deletedAt: null } },
          },
        },
      },
    });
    if (!category || category.deletedAt) throw new NotFoundError('Category not found');

    if (category._count.products > 0) {
      throw new AppError(
        `Cannot delete "${category.name}" because it contains ${category._count.products} product(s). Reassign products or archive the category instead.`,
        400,
        'CATEGORY_HAS_PRODUCTS'
      );
    }
    if (category._count.children > 0) {
      throw new AppError(
        `Cannot delete "${category.name}" because it has ${category._count.children} child categories. Reassign or remove child categories first.`,
        400,
        'CATEGORY_HAS_CHILDREN'
      );
    }

    await prisma.category.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false, archivedAt: new Date() },
    });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'CATEGORY_DELETED',
      entityType: 'Category',
      entityId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, 'AdminCategoriesDelete');
  }
}
