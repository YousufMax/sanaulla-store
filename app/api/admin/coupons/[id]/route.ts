import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError, NotFoundError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';

const updateCouponSchema = z.object({
  isActive: z.boolean().optional(),
  value: z.number().positive().optional(),
  minOrderUSD: z.number().min(0).optional().nullable(),
  maxUses: z.number().int().positive().optional().nullable(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.COUPONS_MANAGE, req);
    const body = await req.json();
    const data = updateCouponSchema.parse(body);

    const existing = await prisma.coupon.findUnique({ where: { id: params.id } });
    if (!existing) throw new NotFoundError('Coupon not found');

    const updated = await prisma.coupon.update({
      where: { id: params.id },
      data,
    });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'COUPON_UPDATED',
      entityType: 'Coupon',
      entityId: updated.id,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleApiError(error, 'AdminCouponPatch');
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.COUPONS_MANAGE, req);
    await prisma.coupon.update({
      where: { id: params.id },
      data: { deletedAt: new Date(), isActive: false },
    });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'COUPON_DELETED',
      entityType: 'Coupon',
      entityId: params.id,
    });

    return NextResponse.json({ success: true, message: 'Coupon deleted' });
  } catch (error) {
    return handleApiError(error, 'AdminCouponDelete');
  }
}
