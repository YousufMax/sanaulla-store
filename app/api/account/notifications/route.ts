import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { handleApiError } from '@/lib/errors';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const [notifications, rewards] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: ctx.userId },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.rewardPoint.aggregate({
        where: { userId: ctx.userId },
        _sum: { points: true },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        notifications,
        rewardPointsBalance: rewards._sum.points ?? 0,
      },
    });
  } catch (error) {
    return handleApiError(error, 'AccountNotifications');
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    await prisma.notification.updateMany({
      where: { userId: ctx.userId, readAt: null },
      data: { readAt: new Date() },
    });
    return NextResponse.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    return handleApiError(error, 'AccountNotificationsMarkRead');
  }
}
