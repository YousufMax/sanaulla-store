import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { productUpdateSchema } from '@/lib/validators';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError, NotFoundError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const product = await prisma.product.findFirst({
      where: {
        OR: [{ id: params.id }, { slug: params.id }],
        deletedAt: null,
      },
      include: {
        brand: true,
        category: true,
        subcategory: true,
        images: { orderBy: { sortOrder: 'asc' } },
        attributes: true,
        variants: {
          where: { isActive: true },
          include: { inventory: true },
        },
        reviews: {
          where: { isApproved: true, deletedAt: null },
          include: { user: { select: { name: true } }, images: true },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!product) {
      throw new NotFoundError('Product not found');
    }

    return NextResponse.json({ success: true, data: product });
  } catch (error) {
    return handleApiError(error, 'ProductDetail');
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.PRODUCTS_WRITE, req);
    const body = await req.json();
    const data = productUpdateSchema.parse(body);

    const existing = await prisma.product.findFirst({
      where: { id: params.id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundError('Product not found');
    }

    const updated = await prisma.product.update({
      where: { id: params.id },
      data,
    });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'PRODUCT_UPDATED',
      entityType: 'Product',
      entityId: updated.id,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleApiError(error, 'ProductUpdate');
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.PRODUCTS_DELETE, req);

    const existing = await prisma.product.findFirst({
      where: { id: params.id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundError('Product not found');
    }

    await prisma.product.update({
      where: { id: params.id },
      data: { deletedAt: new Date(), isActive: false },
    });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'PRODUCT_SOFT_DELETED',
      entityType: 'Product',
      entityId: params.id,
    });

    return NextResponse.json({ success: true, message: 'Product deleted' });
  } catch (error) {
    return handleApiError(error, 'ProductDelete');
  }
}
