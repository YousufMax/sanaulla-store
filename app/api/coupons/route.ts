import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { couponCreateSchema } from '@/lib/validators';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';

export async function GET() {
  try {
    const now = new Date();
    const coupons = await prisma.coupon.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      select: {
        id: true,
        code: true,
        description: true,
        discountType: true,
        value: true,
        minOrderUSD: true,
        expiresAt: true,
      },
    });

    return NextResponse.json({ success: true, data: coupons });
  } catch (error) {
    return handleApiError(error, 'CouponsList');
  }
}

export async function POST(req: NextRequest) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.COUPONS_MANAGE, req);
    const body = await req.json();
    const data = couponCreateSchema.parse(body);

    const coupon = await prisma.coupon.create({
      data: {
        code: data.code,
        description: data.description,
        discountType: data.discountType,
        value: data.value,
        minOrderUSD: data.minOrderUSD ?? null,
        maxUses: data.maxUses ?? null,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
      },
    });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'COUPON_CREATED',
      entityType: 'Coupon',
      entityId: coupon.id,
      metadata: { code: coupon.code },
    });

    return NextResponse.json({ success: true, data: coupon }, { status: 201 });
  } catch (error) {
    return handleApiError(error, 'CouponCreate');
  }
}
