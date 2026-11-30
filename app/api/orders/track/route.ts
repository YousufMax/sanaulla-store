import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { AppError, handleApiError, NotFoundError } from '@/lib/errors';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const orderNumber = searchParams.get('orderNumber')?.trim();
    const email = searchParams.get('email')?.trim().toLowerCase();

    if (!orderNumber || !email) {
      throw new AppError('Order number and email are required to track an order', 400, 'MISSING_PARAMS');
    }

    const order = await prisma.order.findFirst({
      where: {
        orderNumber,
        customerEmail: email,
        deletedAt: null,
      },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
        shipments: true,
        payments: { select: { method: true, status: true, amountUSD: true, currency: true } },
        shippingMethod: { include: { zone: true } },
      },
    });

    if (!order) {
      throw new NotFoundError('No order found matching that order number and email');
    }

    return NextResponse.json({ success: true, data: order });
  } catch (error) {
    return handleApiError(error, 'OrderTrack');
  }
}
