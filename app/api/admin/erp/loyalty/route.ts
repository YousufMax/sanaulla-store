import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { AppError, handleApiError, NotFoundError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await requireStaffPermission(PERMISSIONS.USERS_READ, req);

    const [transactions, customers] = await Promise.all([
      prisma.rewardPoint.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: { user: { select: { id: true, name: true, email: true } } },
      }),
      prisma.user.findMany({
        where: { userType: 'CUSTOMER', deletedAt: null },
        select: {
          id: true,
          name: true,
          email: true,
          rewardPoints: { select: { points: true } },
        },
      }),
    ]);

    const balances = customers.map((c) => {
      const points = c.rewardPoints.reduce((s, r) => s + r.points, 0);
      return {
        userId: c.id,
        name: c.name,
        email: c.email,
        points,
        brandCoinsValueUSD: Number((points / 10).toFixed(2)),
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        rules: {
          earnRate: '10 Points (Brand Coins) per $10 spent',
          redeemRate: '10 Brand Coins = $1.00 USD discount',
          expiryDays: 365,
        },
        balances,
        transactions,
      },
    });
  } catch (error) {
    return handleApiError(error, 'ErpLoyaltyGet');
  }
}

const loyaltyAdjustSchema = z.object({
  userId: z.string().cuid(),
  type: z.enum(['EARNED', 'REDEEMED', 'EXPIRED', 'ADJUSTED']),
  points: z.number().int().min(1).max(100000),
  note: z.string().trim().min(2).max(255),
});

export async function POST(req: NextRequest) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.USERS_MANAGE, req);
    const body = await req.json();
    const data = loyaltyAdjustSchema.parse(body);

    const user = await prisma.user.findUnique({ where: { id: data.userId } });
    if (!user) throw new NotFoundError('Customer not found');

    const delta =
      data.type === 'REDEEMED' || data.type === 'EXPIRED' ? -data.points : data.points;

    const created = await prisma.$transaction(async (tx) => {
      const agg = await tx.rewardPoint.aggregate({
        where: { userId: data.userId },
        _sum: { points: true },
      });
      const currentBalance = agg._sum.points ?? 0;
      if (currentBalance + delta < 0) {
        throw new AppError(
          `Insufficient reward points balance (current: ${currentBalance})`,
          400,
          'INSUFFICIENT_POINTS'
        );
      }

      return tx.rewardPoint.create({
        data: {
          userId: data.userId,
          points: delta,
          type: data.type,
          note: data.note,
        },
      });
    });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'LOYALTY_POINTS_ADJUSTED',
      entityType: 'RewardPoint',
      entityId: created.id,
      metadata: { targetUserId: data.userId, delta, type: data.type },
    });

    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error, 'ErpLoyaltyPost');
  }
}
