import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { AppError, ForbiddenError, handleApiError, NotFoundError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';
import { sendCustomerNotification } from '@/lib/notifications';

const returnSchema = z.object({
  reason: z.string().trim().min(5, 'Please provide a return reason').max(500),
  notes: z.string().trim().max(1000).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireAuth(req);
    const body = await req.json();
    const { reason, notes } = returnSchema.parse(body);

    const order = await prisma.order.findFirst({
      where: { OR: [{ id: params.id }, { orderNumber: params.id }], deletedAt: null },
    });

    if (!order) throw new NotFoundError('Order not found');
    if (order.userId !== ctx.userId && ctx.userType !== 'STAFF') {
      throw new ForbiddenError('You cannot request a return for this order');
    }

    if (order.status !== 'DELIVERED') {
      throw new AppError(
        'Returns can only be requested for delivered orders',
        400,
        'RETURN_NOT_ELIGIBLE'
      );
    }

    const returnRecord = await prisma.$transaction(async (tx) => {
      const createdReturn = await tx.return.create({
        data: {
          orderId: order.id,
          reason,
          notes: notes ?? null,
          status: 'REQUESTED',
        },
      });

      await tx.order.update({
        where: { id: order.id },
        data: { status: 'RETURN_REQUESTED' },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          status: 'RETURN_REQUESTED',
          note: `Return requested: ${reason}`,
          changedBy: ctx.userId,
        },
      });

      return createdReturn;
    });

    await recordAuditLog({
      userId: ctx.userId,
      action: 'ORDER_RETURN_REQUESTED',
      entityType: 'Return',
      entityId: returnRecord.id,
      metadata: { orderNumber: order.orderNumber, reason },
    });

    await sendCustomerNotification({
      userId: order.userId,
      email: order.customerEmail,
      type: 'ORDER_STATUS_UPDATE',
      title: `Return Requested for ${order.orderNumber}`,
      message: `We have received your return request for order ${order.orderNumber}.`,
      orderNumber: order.orderNumber,
    });

    return NextResponse.json({ success: true, data: returnRecord }, { status: 201 });
  } catch (error) {
    return handleApiError(error, 'OrderReturn');
  }
}
