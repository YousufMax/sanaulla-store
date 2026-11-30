import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { AppError, handleApiError, NotFoundError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';

const refundSchema = z.object({
  orderId: z.string().min(1),
  amountUSD: z.number().positive(),
  reason: z.string().trim().min(3).max(500),
  returnId: z.string().cuid().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.FINANCE_MANAGE, req);
    const body = await req.json();
    const data = refundSchema.parse(body);

    const order = await prisma.order.findFirst({
      where: { OR: [{ id: data.orderId }, { orderNumber: data.orderId }], deletedAt: null },
      include: { payments: true },
    });
    if (!order || !order.payments[0]) throw new NotFoundError('Order or payment not found');

    const payment = order.payments[0];
    if (data.amountUSD > Number(payment.amountUSD)) {
      throw new AppError('Refund amount exceeds captured payment amount', 400, 'INVALID_REFUND_AMOUNT');
    }

    const isFullRefund = data.amountUSD >= Number(payment.amountUSD);

    const refund = await prisma.$transaction(async (tx) => {
      const createdRefund = await tx.refund.create({
        data: {
          paymentId: payment.id,
          returnId: data.returnId ?? null,
          amountUSD: data.amountUSD,
          status: 'PROCESSED',
          reason: data.reason,
        },
      });

      await tx.payment.update({
        where: { id: payment.id },
        data: { status: isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED' },
      });

      await tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
          ...(isFullRefund ? { status: 'REFUNDED' } : {}),
        },
      });

      await tx.paymentTransaction.create({
        data: {
          paymentId: payment.id,
          provider: payment.method.toLowerCase(),
          providerReference: `REF-${createdRefund.id}`,
          amountUSD: data.amountUSD,
          status: 'REFUNDED',
        },
      });

      return createdRefund;
    });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'REFUND_PROCESSED',
      entityType: 'Refund',
      entityId: refund.id,
      metadata: { orderNumber: order.orderNumber, amountUSD: data.amountUSD },
    });

    return NextResponse.json({ success: true, data: refund }, { status: 201 });
  } catch (error) {
    return handleApiError(error, 'PaymentRefund');
  }
}
